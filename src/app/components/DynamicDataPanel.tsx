import { useState } from 'react';
import {
  Globe2, Database, Radio, Network, Plug, Zap, Check, X, Plus, Trash2,
  Activity, ChevronRight, Code2, Link2, Cable,
} from 'lucide-react';

type Group = 'http' | 'db' | 'rt' | 'net';
type DriverHTTP = 'http';
type DriverDB = 'tdengine' | 'influxdb' | 'mysql';
type DriverRT = 'websocket' | 'kafka' | 'mqtt';
type DriverNET = 'tcp' | 'udp';
type Driver = DriverHTTP | DriverDB | DriverRT | DriverNET;

interface ConnState { status: 'idle' | 'testing' | 'ok' | 'error'; msg?: string; }

interface BindingRow { id: string; field: string; path: string; type: string; }

const GROUPS: { key: Group; label: string; icon: any; drivers: { id: Driver; name: string }[] }[] = [
  { key: 'http', label: 'HTTP',     icon: Globe2,  drivers: [{ id: 'http',     name: 'HTTP / REST' }] },
  { key: 'db',   label: '数据库',   icon: Database, drivers: [
    { id: 'tdengine', name: 'TDengine' },
    { id: 'influxdb', name: 'InfluxDB' },
    { id: 'mysql',    name: 'MySQL' },
  ]},
  { key: 'rt',   label: '实时消息', icon: Radio,    drivers: [
    { id: 'websocket', name: 'WebSocket' },
    { id: 'kafka',     name: 'Kafka' },
    { id: 'mqtt',      name: 'MQTT' },
  ]},
  { key: 'net',  label: '网络协议', icon: Network,  drivers: [
    { id: 'tcp', name: 'TCP' },
    { id: 'udp', name: 'UDP' },
  ]},
];

interface Props {
  componentName: string;
  onToast?: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function DynamicDataPanel({ componentName, onToast }: Props) {
  const [group, setGroup] = useState<Group>('http');
  const [driver, setDriver] = useState<Driver>('http');
  const [conn, setConn] = useState<ConnState>({ status: 'idle' });

  // HTTP
  const [httpMethod, setHttpMethod] = useState('GET');
  const [httpUrl, setHttpUrl] = useState('');
  const [httpInterval, setHttpInterval] = useState(10);

  // DB
  const [dbHost, setDbHost] = useState('127.0.0.1');
  const [dbPort, setDbPort] = useState(driver === 'mysql' ? 3306 : driver === 'influxdb' ? 8086 : 6041);
  const [dbName, setDbName] = useState('');
  const [dbUser, setDbUser] = useState('root');
  const [dbPwd, setDbPwd] = useState('');
  const [dbSql, setDbSql] = useState('SELECT ts, value FROM metrics WHERE ts > now-1h');

  // RT
  const [rtUrl, setRtUrl] = useState('');
  const [rtTopic, setRtTopic] = useState('');
  const [rtQos, setRtQos] = useState(0);
  const [rtClientId, setRtClientId] = useState(`go-view-${Math.random().toString(36).slice(2, 8)}`);
  const [rtUser, setRtUser] = useState('');
  const [rtPwd, setRtPwd] = useState('');

  // NET
  const [netHost, setNetHost] = useState('192.168.1.10');
  const [netPort, setNetPort] = useState(9000);
  const [netParser, setNetParser] = useState<'hex' | 'ascii' | 'custom'>('custom');
  const [protoSpec, setProtoSpec] = useState(`# 协议字段（按顺序解析字节）
# offset  length  name        type      endian   scale
0         2       header      uint16    big      1
2         1       deviceId    uint8     -        1
3         4       timestamp   uint32    big      1
7         4       flowRate    float32   big      0.01
11        2       crc         uint16    big      1`);

  // Bindings
  const [bindings, setBindings] = useState<BindingRow[]>([
    { id: 'b1', field: 'series[0].data', path: 'data.values', type: 'array' },
  ]);

  const switchGroup = (g: Group) => {
    setGroup(g);
    const first = GROUPS.find(x => x.key === g)!.drivers[0].id;
    setDriver(first);
    setConn({ status: 'idle' });
  };

  const testConnection = () => {
    setConn({ status: 'testing' });
    const fail = Math.random() < 0.15;
    setTimeout(() => {
      if (fail) {
        setConn({ status: 'error', msg: '连接超时（mock）' });
        onToast?.('连接失败', 'error');
      } else {
        setConn({ status: 'ok', msg: `${labelOf(driver)} 已连通` });
        onToast?.('连接成功', 'success');
      }
    }, 600);
  };

  const fire = () => {
    onToast?.(`已请求 ${labelOf(driver)} 数据`, 'success');
  };

  const addBinding = () =>
    setBindings(prev => [...prev, { id: `b${Date.now()}`, field: '', path: '', type: 'string' }]);
  const removeBinding = (id: string) => setBindings(prev => prev.filter(b => b.id !== id));
  const updateBinding = (id: string, patch: Partial<BindingRow>) =>
    setBindings(prev => prev.map(b => (b.id === id ? { ...b, ...patch } : b)));

  return (
    <div className="p-3 space-y-3">
      {/* Group tabs */}
      <div className="grid grid-cols-4 gap-1">
        {GROUPS.map(g => {
          const I = g.icon; const active = group === g.key;
          return (
            <button
              key={g.key}
              onClick={() => switchGroup(g.key)}
              className={`flex flex-col items-center gap-0.5 py-2 rounded transition-all ${
                active ? 'bg-[#1677ff]/15 border border-[#1677ff] text-[#4a9eff]'
                       : 'bg-[#03142d] border border-[#1a3a6e] text-[#8ba8c8] hover:text-[#c8dcf8]'
              }`}
            >
              <I className="w-3.5 h-3.5" />
              <span className="text-[10px]">{g.label}</span>
            </button>
          );
        })}
      </div>

      {/* Driver select */}
      <div>
        <div className="text-[10px] text-[#4a6a96] mb-1">驱动</div>
        <div className="flex flex-wrap gap-1">
          {GROUPS.find(x => x.key === group)!.drivers.map(d => (
            <button
              key={d.id}
              onClick={() => { setDriver(d.id); setConn({ status: 'idle' }); }}
              className={`px-2.5 h-7 rounded text-[11px] transition-all ${
                driver === d.id ? 'bg-[#1677ff] text-white'
                                : 'bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] hover:border-[#1677ff]'
              }`}
            >{d.name}</button>
          ))}
        </div>
      </div>

      {/* Config */}
      <div className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] text-[#4a9eff]">
          <Plug className="w-3 h-3" />连接配置
        </div>

        {group === 'http' && (
          <>
            <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
              <select value={httpMethod} onChange={e => setHttpMethod(e.target.value)}
                className="h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
              </select>
              <input value={httpUrl} onChange={e => setHttpUrl(e.target.value)}
                placeholder="https://api.example.com/data"
                className="h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
            </div>
            <Field label="刷新间隔(秒)">
              <input type="number" value={httpInterval} onChange={e => setHttpInterval(Number(e.target.value) || 0)}
                className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
            </Field>
            <Field label="Headers">
              <textarea rows={2} placeholder='{"Authorization":"Bearer ..."}'
                className="w-full px-2 py-1.5 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff] resize-none font-mono" />
            </Field>
          </>
        )}

        {group === 'db' && (
          <>
            <div className="grid grid-cols-[1fr_100px] gap-2">
              <Field label="主机">
                <input value={dbHost} onChange={e => setDbHost(e.target.value)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
              <Field label="端口">
                <input type="number" value={dbPort} onChange={e => setDbPort(Number(e.target.value) || 0)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
            </div>
            <Field label={driver === 'influxdb' ? 'Bucket / Org' : '数据库名'}>
              <input value={dbName} onChange={e => setDbName(e.target.value)}
                placeholder={driver === 'tdengine' ? 'iot_db' : driver === 'influxdb' ? 'metrics' : 'business'}
                className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={driver === 'influxdb' ? 'Token' : '用户名'}>
                <input value={dbUser} onChange={e => setDbUser(e.target.value)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
              <Field label="密码">
                <input type="password" value={dbPwd} onChange={e => setDbPwd(e.target.value)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
            </div>
            <Field label={driver === 'influxdb' ? 'Flux 查询' : 'SQL 查询'}>
              <textarea rows={4} value={dbSql} onChange={e => setDbSql(e.target.value)}
                className="w-full px-2 py-1.5 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff] resize-none font-mono" />
            </Field>
          </>
        )}

        {group === 'rt' && (
          <>
            <Field label={driver === 'websocket' ? 'WS URL' : driver === 'kafka' ? 'Brokers' : 'MQTT Broker'}>
              <input value={rtUrl} onChange={e => setRtUrl(e.target.value)}
                placeholder={
                  driver === 'websocket' ? 'wss://example.com/socket'
                  : driver === 'kafka' ? 'kafka-1:9092,kafka-2:9092'
                  : 'mqtt://broker.emqx.io:1883'
                }
                className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
            </Field>
            {driver !== 'websocket' && (
              <div className="grid grid-cols-[1fr_80px] gap-2">
                <Field label={driver === 'kafka' ? 'Topic / Group' : '订阅 Topic'}>
                  <input value={rtTopic} onChange={e => setRtTopic(e.target.value)}
                    placeholder={driver === 'kafka' ? 'sensor.flow / cg-1' : 'station/+/flow'}
                    className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                </Field>
                {driver === 'mqtt' && (
                  <Field label="QoS">
                    <select value={rtQos} onChange={e => setRtQos(Number(e.target.value))}
                      className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                      <option value={0}>0</option><option value={1}>1</option><option value={2}>2</option>
                    </select>
                  </Field>
                )}
              </div>
            )}
            {driver === 'mqtt' && (
              <Field label="ClientID">
                <input value={rtClientId} onChange={e => setRtClientId(e.target.value)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Field label="用户名"><input value={rtUser} onChange={e => setRtUser(e.target.value)}
                className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" /></Field>
              <Field label="密码"><input type="password" value={rtPwd} onChange={e => setRtPwd(e.target.value)}
                className="w-full h-7 px-2 rounded text-[#0a1f3e] text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" /></Field>
            </div>
          </>
        )}

        {group === 'net' && (
          <>
            <div className="grid grid-cols-[1fr_100px] gap-2">
              <Field label="主机/IP">
                <input value={netHost} onChange={e => setNetHost(e.target.value)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
              <Field label="端口">
                <input type="number" value={netPort} onChange={e => setNetPort(Number(e.target.value) || 0)}
                  className="w-full h-7 px-2 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
              </Field>
            </div>
            <Field label="解析模式">
              <div className="flex gap-1">
                {(['hex', 'ascii', 'custom'] as const).map(m => (
                  <button key={m} onClick={() => setNetParser(m)}
                    className={`px-2.5 h-6 rounded text-[10px] transition-all ${
                      netParser === m ? 'bg-[#1677ff] text-white'
                                       : 'bg-[#0a1f3e] border border-[#1a3a6e] text-[#c8dcf8] hover:border-[#1677ff]'
                    }`}
                  >{m === 'hex' ? '十六进制' : m === 'ascii' ? 'ASCII' : '自定义协议'}</button>
                ))}
              </div>
            </Field>
            {netParser === 'custom' && (
              <Field label="协议规范">
                <textarea rows={6} value={protoSpec} onChange={e => setProtoSpec(e.target.value)}
                  className="w-full px-2 py-1.5 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff] resize-none font-mono whitespace-pre" />
                <div className="text-[10px] text-[#4a6a96] mt-1">按字节偏移定义字段，支持 uint8/16/32、float32、bytes、CRC 校验等</div>
              </Field>
            )}
          </>
        )}

        {/* Test / Trigger */}
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={testConnection}
            disabled={conn.status === 'testing'}
            className="flex-1 h-7 rounded text-[11px] text-[#4a9eff] border border-[#1677ff]/50 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 flex items-center justify-center gap-1 disabled:opacity-60"
          >
            {conn.status === 'testing' ? <Activity className="w-3 h-3 animate-pulse" /> : <Cable className="w-3 h-3" />}
            {conn.status === 'testing' ? '测试中…' : '测试连接'}
          </button>
          <button onClick={fire}
            className="flex-1 h-7 rounded text-[11px] text-white bg-[#1677ff] hover:bg-[#0958d9] flex items-center justify-center gap-1">
            <Zap className="w-3 h-3" />立即拉取
          </button>
        </div>

        {conn.status !== 'idle' && conn.status !== 'testing' && (
          <div className={`flex items-center gap-1.5 text-[10px] px-2 py-1 rounded ${
            conn.status === 'ok'
              ? 'bg-[#22c55e]/10 border border-[#22c55e]/40 text-[#22c55e]'
              : 'bg-[#ff4d4f]/10 border border-[#ff4d4f]/40 text-[#ff4d4f]'
          }`}>
            {conn.status === 'ok' ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            {conn.msg}
          </div>
        )}
      </div>

      {/* Data binding */}
      <div className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-[#a855f7]">
            <Link2 className="w-3 h-3" />数据绑定
          </div>
          <button onClick={addBinding} className="flex items-center gap-1 px-2 h-6 rounded text-[10px] text-[#a855f7] border border-[#a855f7]/40 hover:bg-[#a855f7]/10">
            <Plus className="w-3 h-3" />新增
          </button>
        </div>
        <div className="text-[10px] text-[#4a6a96]">将数据源字段绑定到「{componentName}」的属性，更新时自动刷新</div>
        {bindings.length === 0 ? (
          <div className="text-center text-[10px] text-[#4a6a96] py-3">暂无绑定</div>
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-[1fr_1fr_70px_24px] gap-1.5 text-[10px] text-[#4a6a96] px-1">
              <span>组件字段</span><span>数据路径</span><span>类型</span><span></span>
            </div>
            {bindings.map(b => (
              <div key={b.id} className="grid grid-cols-[1fr_1fr_70px_24px] gap-1.5 items-center">
                <input value={b.field} placeholder="series[0].data"
                  onChange={e => updateBinding(b.id, { field: e.target.value })}
                  className="h-6 px-1.5 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#a855f7] font-mono" />
                <input value={b.path} placeholder="data.values"
                  onChange={e => updateBinding(b.id, { path: e.target.value })}
                  className="h-6 px-1.5 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#a855f7] font-mono" />
                <select value={b.type} onChange={e => updateBinding(b.id, { type: e.target.value })}
                  className="h-6 px-1 rounded text-[10px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                  <option>string</option><option>number</option><option>boolean</option><option>array</option><option>object</option>
                </select>
                <button onClick={() => removeBinding(b.id)} className="w-6 h-6 rounded text-[#8ba8c8] hover:text-[#ff4d4f] hover:bg-[#ff4d4f]/10 flex items-center justify-center">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter / transform */}
      <div className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] text-[#4a9eff]">
          <Code2 className="w-3 h-3" />过滤与转换
        </div>
        <div className="text-[10px] text-[#4a6a96]">编写 JS 函数在数据写入组件前做转换 / 校验 / 单位换算</div>
        <textarea rows={3} defaultValue={`(raw) => {\n  // return shape compatible with bound fields\n  return raw\n}`}
          className="w-full px-2 py-1.5 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff] resize-none font-mono" />
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#4a6a96] w-16 shrink-0">全局过滤器</span>
          <select className="flex-1 h-6 px-2 rounded text-[10px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>请选择过滤器</option>
            <option>字段重命名</option>
            <option>时间格式化</option>
            <option>单位换算</option>
          </select>
        </div>
      </div>

      {/* Helper */}
      <div className="text-[10px] text-[#4a6a96] flex items-center gap-1">
        <ChevronRight className="w-3 h-3" />
        当前驱动：<span className="text-[#c8dcf8]">{labelOf(driver)}</span>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      {children}
      <div className="text-[10px] text-[#4a6a96] mt-0.5">{label}</div>
    </div>
  );
}

function labelOf(d: Driver): string {
  switch (d) {
    case 'http': return 'HTTP';
    case 'tdengine': return 'TDengine';
    case 'influxdb': return 'InfluxDB';
    case 'mysql': return 'MySQL';
    case 'websocket': return 'WebSocket';
    case 'kafka': return 'Kafka';
    case 'mqtt': return 'MQTT';
    case 'tcp': return 'TCP';
    case 'udp': return 'UDP';
  }
}
