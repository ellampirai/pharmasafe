/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, 
  Bluetooth, 
  BluetoothOff, 
  Battery, 
  Clock, 
  Calendar, 
  Bell, 
  User, 
  Settings,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  BrainCircuit,
  RefreshCw,
  Plus,
  MessageSquareHeart,
  ChevronRight,
  TrendingUp,
  Camera,
  ScanFace,
  Volume2,
  Lock,
  Unlock,
  ShieldAlert
} from 'lucide-react';
import { useRef } from 'react';
import { useBluetooth } from './lib/bluetooth';
import { cn } from './lib/utils';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

const ADHERENCE_DATA = [
  { name: 'Mon', rate: 100 },
  { name: 'Tue', rate: 66 },
  { name: 'Wed', rate: 100 },
  { name: 'Thu', rate: 100 },
  { name: 'Fri', rate: 33 },
  { name: 'Sat', rate: 100 },
  { name: 'Sun', rate: 100 },
];

export default function App() {
  const { 
    status, 
    error, 
    deviceData, 
    connect, 
    disconnect, 
    startSimulation, 
    isSimulated, 
    toggleCompartment, 
    popBubble,
    setFaceStatus
  } = useBluetooth();
  const [aiAdvice, setAiAdvice] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop any pending speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startFaceScan = async () => {
    setFaceStatus('scanning');
    speak("Please look into the camera for identity verification.");
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      // Simulate scanning process
      setTimeout(() => {
        const isSuccess = Math.random() > 0.2; // 80% success rate in simulation
        if (isSuccess) {
          setFaceStatus('verified');
          speak("Identity verified. You may now proceed with your medication.");
        } else {
          setFaceStatus('mismatch');
          speak("Identity mismatch detected. Access to medication compartments has been locked. Caregiver notified.");
          setNotifications(prev => ["Identity mismatch alert sent to caregiver", ...prev]);
        }
        
        // Stop camera stream
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      }, 3000);
    } catch (err) {
      console.error("Camera access failed:", err);
      setFaceStatus('idle');
      speak("Camera access failed. Please ensure permissions are granted.");
    }
  };

  const handleCompartmentToggle = (key: 'morning' | 'afternoon' | 'night') => {
    if (deviceData.faceStatus !== 'verified') {
      speak("Access blocked. Please complete face recognition identity check first.");
      return;
    }
    toggleCompartment(key);
  };

  const fetchAiAdvice = async () => {
    setIsAiLoading(true);
    try {
      const res = await fetch('/api/ai/advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: ADHERENCE_DATA,
          schedule: { morning: "Aspirin", afternoon: "Vitamin D", night: "Metformin" }
        })
      });
      const data = await res.json();
      setAiAdvice(data.advice);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'connected') {
      fetchAiAdvice();
    }
  }, [status]);

  return (
    <div className="min-h-screen flex bg-[#F1F5F9] font-sans text-slate-900 overflow-hidden border-8 border-slate-200">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 flex flex-col h-screen hidden md:flex shrink-0">
        <div className="p-8">
          <div className="flex items-center gap-3 text-white mb-12">
            <div className="w-8 h-8 bg-teal-500 rounded-sm flex items-center justify-center font-bold text-lg italic uppercase ring-2 ring-teal-400/30">P+</div>
            <span className="text-xl font-bold tracking-tight uppercase">PharmaSafe AI</span>
          </div>
          <nav className="flex flex-col gap-1">
            <NavItem icon={<Activity size={18} />} label="Dashboard" active />
            <NavItem icon={<Calendar size={18} />} label="Medicine Log" />
            <NavItem icon={<Bluetooth size={18} />} label="BLE Sync" accent />
            <NavItem icon={<MessageSquareHeart size={18} />} label="Caregiver" />
            <NavItem icon={<Settings size={18} />} label="Settings" />
          </nav>
        </div>
        
        <div className="mt-auto p-8 border-t border-slate-800 bg-slate-950/30">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 font-bold">Sync Engine</div>
          <div className="text-sm text-teal-400 font-mono tracking-tighter flex items-center gap-2">
            <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(20,184,166,0.6)]"></span>
            v2.4.1.0_STABLE
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Top Header / Status Bar */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-10 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-black uppercase tracking-tighter italic">System Overview</h1>
            <div className={cn(
              "flex items-center gap-2 px-3 py-1 rounded border text-xs font-bold uppercase tracking-wide transition-colors",
              status === 'connected' ? "bg-teal-50 text-teal-700 border-teal-200" : 
              status === 'error' ? "bg-red-50 text-red-700 border-red-200" : 
              "bg-slate-50 text-slate-400 border-slate-200"
            )}>
              <span className={cn(
                "w-2 h-2 rounded-full",
                status === 'connected' ? "bg-teal-500 animate-pulse" : 
                status === 'error' ? "bg-red-500" :
                "bg-slate-300"
              )}></span>
              {status === 'connected' ? `PharmaSafe-Box ${isSimulated ? '(Sim)' : ''} Connected` : 
               status === 'error' ? "Sync Failed" : "Device Disconnected"}
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            {status === 'connected' && (
              <>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">RSSI Strength</span>
                  <div className="flex gap-1 h-3 items-end">
                    <div className="w-1.5 h-1 bg-teal-500 rounded-full"></div>
                    <div className="w-1.5 h-2 bg-teal-500 rounded-full"></div>
                    <div className="w-1.5 h-3 bg-teal-500 rounded-full"></div>
                    <div className="w-1.5 h-2 bg-slate-200 rounded-full"></div>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Box Battery</span>
                  <span className="font-mono font-bold text-slate-700">{deviceData.battery}%</span>
                </div>
              </>
            )}
            <div className="flex items-center gap-3">
              {(status === 'error' || status === 'disconnected') && (
                <button 
                  onClick={startSimulation}
                  className="px-4 py-2 border border-slate-200 text-slate-500 text-xs font-bold uppercase tracking-widest hover:bg-slate-50 transition-colors"
                >
                  Simulation Mode
                </button>
              )}
              <button 
                onClick={status === 'connected' ? disconnect : connect}
                className="px-6 py-2 bg-slate-900 text-white text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {status === 'connected' ? 'Force Sync' : status === 'scanning' ? 'Scanning...' : 'Connect Device'}
              </button>
            </div>
          </div>
        </header>

        {/* Content Grid */}
        <div className="p-10 grid grid-cols-12 gap-8 min-h-0 relative">
          <AnimatePresence>
            {status === 'error' && error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="col-span-12 p-8 bg-red-50 border-2 border-red-200 flex flex-col md:flex-row items-start gap-8 shadow-md"
              >
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                  <AlertCircle className="text-red-600" size={28} />
                </div>
                <div className="flex-1">
                  <h4 className="text-xl font-black uppercase tracking-tighter italic text-red-900 mb-2">{error.message}</h4>
                  <p className="text-xs text-red-700 font-bold uppercase tracking-widest mb-4">{error.action}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                    {error.steps.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-white/60 p-3 border border-red-100 italic text-xs text-red-800">
                        <div className="w-5 h-5 rounded-sm bg-red-600 text-white flex items-center justify-center font-bold shrink-0">{idx + 1}</div>
                        {step}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-4">
                    <button 
                      onClick={connect}
                      className="px-8 py-3 bg-red-600 text-white text-xs font-black uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                    >
                      Re-attempt Pairing
                    </button>
                    <button 
                      onClick={startSimulation}
                      className="px-8 py-3 bg-white border border-red-200 text-red-600 text-xs font-black uppercase tracking-widest hover:bg-red-50 transition-all"
                    >
                      Bypass to Simulation
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Today's Schedule */}
          <section className="col-span-12 lg:col-span-8 bg-white border border-slate-200 p-8 flex flex-col shadow-sm">
            <div className="flex justify-between items-end mb-8">
              <h2 className="geometric-heading">Daily Regimen Status</h2>
              <span className="text-sm text-slate-400 font-medium">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
            
            <div className="flex-1 relative mt-4">
              {/* Timeline Track */}
              <div className="absolute left-8 top-0 bottom-0 w-[2px] bg-slate-100 hidden md:block"></div>
              
              <div className="space-y-12">
                <TimelineSlot 
                  label="Morning" 
                  time="08:00 AM" 
                  medicine="Aspirin 81mg"
                  status={deviceData.morning}
                  onToggle={() => handleCompartmentToggle('morning')}
                  isFirst
                />
                <TimelineSlot 
                  label="Afternoon" 
                  time="02:00 PM" 
                  medicine="Vitamin D3"
                  status={deviceData.afternoon}
                  onToggle={() => handleCompartmentToggle('afternoon')}
                />
                <TimelineSlot 
                  label="Night" 
                  time="09:00 PM" 
                  medicine="Metformin 500mg"
                  status={deviceData.night}
                  onToggle={() => handleCompartmentToggle('night')}
                  isLast
                />
              </div>
            </div>
          </section>

          {/* Face Recognition & Telemetry */}
          <section className="col-span-12 lg:col-span-4 space-y-8">
            <div className="bg-white border border-slate-200 p-8 shadow-sm flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <h2 className="geometric-heading">Biometric Guard</h2>
                <div className={cn(
                  "px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest",
                  deviceData.faceStatus === 'verified' ? "bg-teal-50 text-teal-600" :
                  deviceData.faceStatus === 'mismatch' ? "bg-red-50 text-red-600" :
                  "bg-slate-50 text-slate-500"
                )}>
                  {deviceData.faceStatus}
                </div>
              </div>

              <div className="aspect-video bg-slate-900 mb-6 relative overflow-hidden group">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  muted 
                  playsInline 
                  className={cn(
                    "w-full h-full object-cover grayscale opacity-50",
                    deviceData.faceStatus === 'scanning' && "opacity-100 grayscale-0"
                  )}
                />
                {deviceData.faceStatus === 'idle' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-3">
                    <Camera size={48} className="opacity-20" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Camera Suspended</span>
                  </div>
                )}
                {deviceData.faceStatus === 'scanning' && (
                  <div className="absolute inset-0 border-2 border-teal-500/50">
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-teal-500 animate-scan shadow-[0_0_15px_rgba(20,184,166,1)]"></div>
                  </div>
                )}
                {deviceData.faceStatus === 'verified' && (
                  <div className="absolute inset-0 bg-teal-500/20 flex items-center justify-center border-4 border-teal-500">
                    <CheckCircle2 size={64} className="text-teal-500" />
                  </div>
                )}
                {deviceData.faceStatus === 'mismatch' && (
                  <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center border-4 border-red-500">
                    <ShieldAlert size={64} className="text-red-500" />
                  </div>
                )}
              </div>

              <button 
                onClick={startFaceScan}
                disabled={status !== 'connected' || deviceData.faceStatus === 'scanning'}
                className={cn(
                  "w-full py-4 font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 transition-all",
                  deviceData.faceStatus === 'verified' 
                    ? "bg-teal-500 text-white cursor-default" 
                    : "bg-slate-900 text-white hover:bg-slate-800"
                )}
              >
                {deviceData.faceStatus === 'scanning' ? (
                  <>
                    <ScanFace size={18} className="animate-pulse" />
                    Analysing Bio-Hash...
                  </>
                ) : deviceData.faceStatus === 'verified' ? (
                  <>
                    <Unlock size={18} />
                    Identity Confirmed
                  </>
                ) : (
                  <>
                    <ScanFace size={18} />
                    Start Biometric Check
                  </>
                )}
              </button>

              <div className="mt-6 flex items-center gap-3 p-4 bg-indigo-50 border border-indigo-100 text-indigo-700 italic text-[11px]">
                  <Volume2 size={16} className="shrink-0" />
                  Voice Guidance Active: "Look directly at the scanner to unlock medication bins."
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-8 shadow-sm flex flex-col">
              <h2 className="geometric-heading mb-8">Hardware Telemetry</h2>
              <div className="space-y-8 flex-1">
                <div>
                  <div className="flex justify-between text-xs font-bold uppercase mb-2">
                    <span>Connection Stability</span>
                    <span className="text-teal-500">98.4%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="w-[98.4%] h-full bg-teal-500 rounded-full"></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-xs font-bold uppercase mb-2">
                    <span>Weekly Adherence</span>
                    <span className="text-amber-500">92%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="w-[92%] h-full bg-amber-500 rounded-full"></div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <div className="flex items-center gap-2 mb-4">
                    <BrainCircuit size={16} className="text-indigo-600" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI Clinical Feedback</span>
                  </div>
                  <div className={cn(
                    "p-4 rounded-sm border text-xs leading-relaxed",
                    isAiLoading ? "bg-slate-50 border-slate-100 animate-pulse" : "bg-indigo-50/50 border-indigo-100 text-slate-600"
                  )}>
                    {isAiLoading ? "Processing telemetry data..." : aiAdvice || "Awaiting hardware synchronization..."}
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Service UUID</div>
                <div className="text-[10px] font-mono bg-slate-50 p-2 border border-slate-100 truncate text-slate-500">
                  00001101-0000-1000-8000-00805F9B34FB
                </div>
              </div>
            </div>
          </section>

          {/* Smart Blister Pack Section */}
          <section className="col-span-12">
            <BlisterPack bubbles={deviceData.blisterPack} onPop={popBubble} />
          </section>

          {/* Sync Log (Footer Section) */}
          <section className="col-span-12 bg-white border border-slate-200 flex flex-col shadow-sm mb-10 overflow-hidden">
            <div className="px-8 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-teal-500 rounded-full"></div>
                <span className="text-xs font-black uppercase tracking-widest">Real-time Transmission Log</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400 uppercase">Auto-refresh active</span>
            </div>
            <div className="overflow-x-auto font-mono text-[11px]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase">
                    <th className="py-4 px-8 font-bold">Timestamp</th>
                    <th className="py-4 font-bold">Event Type</th>
                    <th className="py-4 font-bold">Raw JSON Payload</th>
                    <th className="py-4 px-8 text-right font-bold">Latency</th>
                  </tr>
                </thead>
                <tbody className="text-slate-600">
                  <tr className="border-b border-slate-50 bg-teal-50/20">
                    <td className="py-3 px-8 italic font-bold text-slate-500">{new Date().toLocaleTimeString()}</td>
                    <td className="font-black text-teal-600 uppercase italic">Sync_Success</td>
                    <td className="truncate max-w-md">{`{"morning":"${deviceData.morning}", "bat":${deviceData.battery}, "rssi":${deviceData.rssi}}`}</td>
                    <td className="py-3 px-8 text-right font-bold text-teal-500">2ms</td>
                  </tr>
                  <tr className="border-b border-slate-50">
                    <td className="py-3 px-8 text-slate-400 italic">2s ago</td>
                    <td className="uppercase font-bold text-slate-500">Health_Ping</td>
                    <td className="truncate max-w-md">{"{\"hw_version\":\"2.4\", \"temp\":24.2, \"uptime\":\"01:22:15\"}"}</td>
                    <td className="py-3 px-8 text-right text-slate-400">12ms</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false, accent = false }: { icon: any, label: string, active?: boolean, accent?: boolean }) {
  return (
    <div className="flex items-center relative group">
      {active && <div className="absolute left-[-32px] w-1 h-6 bg-teal-500"></div>}
      <button className={cn(
        "flex-1 flex items-center gap-3 py-3 px-0 font-medium transition-all text-sm",
        active ? "text-white" : accent ? "text-teal-400 font-bold uppercase tracking-widest text-[11px]" : "text-slate-400 hover:text-white"
      )}>
        <span className={cn(active ? "text-teal-400" : "")}>{icon}</span>
        <span>{accent ? `• ${label}` : label}</span>
      </button>
    </div>
  );
}

function TimelineSlot({ label, time, medicine, status, onToggle, isFirst, isLast }: any) {
  const statusConfig = {
    opened: { text: 'TAKEN', bg: 'bg-teal-50', color: 'text-teal-600', dot: 'bg-teal-500 ring-teal-100' },
    closed: { text: 'PENDING', bg: 'bg-amber-50', color: 'text-amber-600 italic', dot: 'bg-amber-500 ring-amber-100' },
    missed: { text: 'MISSED', bg: 'bg-red-50', color: 'text-red-600', dot: 'bg-red-500 ring-red-100' }
  };
  
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.closed;

  return (
    <div className="relative flex items-start gap-12 group cursor-pointer" onClick={onToggle}>
      {/* Time Column */}
      <div className="w-16 pt-1 text-right shrink-0">
        <span className="text-[11px] font-black uppercase tracking-tighter text-slate-400 group-hover:text-slate-600 transition-colors">
          {time}
        </span>
      </div>

      {/* Connection Node */}
      <div className="relative z-10 py-1 hidden md:block">
        <div className={cn(
          "w-4 h-4 rounded-full ring-4 transition-all duration-500",
          config.dot
        )}></div>
        {status === 'opened' && !isLast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[2px] h-20 bg-teal-500"></div>
        )}
      </div>

      {/* Content Card */}
      <div className={cn(
        "flex-1 p-6 border-l-4 transition-all duration-300 shadow-sm",
        status === 'opened' ? "bg-white border-teal-500" : "bg-white border-slate-200",
        status === 'missed' && "bg-red-50 border-red-500"
      )}>
        <div className="flex justify-between items-start mb-2">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{label}</span>
            <h4 className="text-lg font-black tracking-tight text-slate-800">{medicine}</h4>
          </div>
          <div className={cn("px-4 py-1 text-[10px] font-black uppercase tracking-widest", config.bg, config.color)}>
            {config.text}
          </div>
        </div>
        <div className="flex items-center justify-between mt-4">
          <p className="text-[11px] text-slate-500 italic">
            {status === 'opened' ? `Log: Confirmed at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : `Awaiting hardware trigger...`}
          </p>
          <div className="flex items-center gap-1 text-[10px] font-bold text-slate-300 uppercase italic">
            Tap to Override <ChevronRight size={12} />
          </div>
        </div>
      </div>
    </div>
  );
}

function BlisterPack({ bubbles, onPop }: { bubbles: any[], onPop: (id: number) => void }) {
  return (
    <div className="bg-white border border-slate-200 p-8 shadow-sm flex flex-col">
      <div className="flex justify-between items-end mb-8">
        <h2 className="geometric-heading">Smart Blister Pack (BLE Strip)</h2>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">10 Units • Conductive Layer Sensor</span>
      </div>
      
      <div className="grid grid-cols-5 md:grid-cols-10 gap-6">
        {bubbles.map((bubble) => (
          <div 
            key={bubble.id} 
            onClick={() => bubble.status === 'intact' && onPop(bubble.id)}
            className={cn(
              "aspect-square rounded-full flex items-center justify-center border-4 transition-all duration-500 cursor-pointer relative",
              bubble.status === 'broken' 
                ? "bg-slate-50 border-slate-100 shadow-inner" 
                : "bg-white border-slate-200 hover:border-teal-400 shadow-sm hover:scale-105 active:scale-95"
            )}
          >
            {bubble.status === 'broken' ? (
              <div className="w-full h-full rounded-full flex items-center justify-center overflow-hidden opacity-30">
                <div className="w-[80%] h-[1px] bg-slate-400 rotate-45 absolute" />
                <div className="w-[80%] h-[1px] bg-slate-400 -rotate-45 absolute" />
              </div>
            ) : (
                <div className="w-5 h-5 bg-teal-500/10 border border-teal-500/20 rounded-full animate-pulse shadow-[0_0_12px_rgba(20,184,166,0.2)]" />
            )}
            <span className={cn(
              "absolute -top-1 -right-1 text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-sm",
              bubble.status === 'broken' ? "bg-slate-200 text-slate-500" : "bg-teal-500 text-white"
            )}>
              {bubble.id}
            </span>
          </div>
        ))}
      </div>
      
      <div className="mt-8 flex items-center gap-6">
        <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-teal-500" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Conductive Intact</span>
        </div>
        <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-slate-200 p-[2px] border border-slate-300">
                <div className="w-full h-full bg-white rounded-full flex items-center justify-center relative"><div className="w-[1px] h-full bg-slate-300 rotate-45" /></div>
            </div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Circuit Disrupted</span>
        </div>
        <p className="ml-auto text-[10px] text-slate-400 italic">Bubble breakage breaks conduction path • Exact timestamp recorded</p>
      </div>
    </div>
  );
}

function PillSlot({ label, time, medicine, status, color, onToggle }: any) {
  const colors = {
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200', icon: 'bg-amber-100' },
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', icon: 'bg-blue-100' },
    indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', border: 'border-indigo-200', icon: 'bg-indigo-100' }
  };
  
  const c = colors[color as keyof typeof colors];

  return (
    <div className={cn(
      "p-5 rounded-3xl border transition-all relative overflow-hidden cursor-pointer",
      status === 'opened' ? "bg-emerald-50 border-emerald-200" : "bg-white border-slate-200",
      status === 'missed' && "bg-red-50 border-red-200"
    )} onClick={onToggle}>
      <div className="flex items-center justify-between mb-4">
        <div className={cn("px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", c.bg, c.text)}>
          {label}
        </div>
        <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
          <Clock size={12} /> {time}
        </div>
      </div>
      
      <h4 className="font-display font-bold text-slate-800 mb-1">{medicine}</h4>
      <p className="text-xs text-slate-500 mb-6 font-medium">1 Tablet • Orally</p>

      <div className="flex items-center justify-between mt-auto">
        {status === 'opened' ? (
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
            <CheckCircle2 size={18} />
            Taken
          </div>
        ) : (
          <div className="flex items-center gap-2 text-slate-400 font-bold text-sm">
            <Clock size={18} />
            Pending
          </div>
        )}
        <ChevronRight size={18} className="text-slate-300" />
      </div>
    </div>
  );
}

function ToggleRule({ label, active = false }: { label: string, active?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[11px] font-medium text-slate-600">{label}</span>
      <div className={cn(
        "w-8 h-4 rounded-full p-0.5 transition-colors cursor-pointer",
        active ? "bg-emerald-500" : "bg-slate-300"
      )}>
        <div className={cn(
          "w-3 h-3 bg-white rounded-full transition-transform",
          active ? "translate-x-4" : "translate-x-0"
        )} />
      </div>
    </div>
  );
}
