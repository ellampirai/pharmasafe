import { useState, useEffect, useCallback } from 'react';

export type CompartmentStatus = 'opened' | 'closed' | 'missed';

export interface BlisterBubble {
  id: number;
  status: 'intact' | 'broken';
  timestamp: string | null;
}

export type FaceVerificationStatus = 'idle' | 'scanning' | 'verified' | 'mismatch';

export interface BoxData {
  morning: CompartmentStatus;
  afternoon: CompartmentStatus;
  night: CompartmentStatus;
  blisterPack: BlisterBubble[];
  faceStatus: FaceVerificationStatus;
  battery: number;
  timestamp: string;
  rssi: number;
}

export type ConnectionStatus = 'disconnected' | 'scanning' | 'connected' | 'error';

export interface BluetoothError {
  type: 'unsupported' | 'cancelled' | 'denied' | 'range' | 'pairing' | 'unknown';
  message: string;
  action: string;
  steps: string[];
}

export function useBluetooth() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<BluetoothError | null>(null);
  const [deviceData, setDeviceData] = useState<BoxData>({
    morning: 'closed',
    afternoon: 'closed',
    night: 'closed',
    blisterPack: Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      status: 'intact',
      timestamp: null
    })),
    faceStatus: 'idle',
    battery: 100,
    timestamp: new Date().toISOString(),
    rssi: -50
  });

  const [isSimulated, setIsSimulated] = useState(false);

  const simulateData = useCallback(() => {
    setDeviceData(prev => ({
      ...prev,
      rssi: -50 + Math.floor(Math.random() * 20),
      battery: Math.max(0, prev.battery - (Math.random() > 0.9 ? 1 : 0)),
      timestamp: new Date().toISOString()
    }));
  }, []);

  useEffect(() => {
    if (status === 'connected') {
      const interval = setInterval(simulateData, 10000);
      return () => clearInterval(interval);
    }
  }, [status, simulateData]);

  const connect = async () => {
    setStatus('scanning');
    setError(null);
    
    // Check if Web Bluetooth is available
    if (!(navigator as any).bluetooth) {
      setError({
        type: 'unsupported',
        message: 'Bluetooth is not supported in this browser.',
        action: 'Your current browser lacks Web Bluetooth capabilities.',
        steps: [
          'Switch to a compatible browser (Chrome, Edge, or Opera)',
          'Ensure you are using an HTTPS connection',
          'Use Simulation Mode to explore the interface without a device'
        ]
      });
      setStatus('error');
      return;
    }

    try {
      const device = await (navigator as any).bluetooth.requestDevice({
        filters: [{ name: 'PharmaSafe-Box' }],
        optionalServices: ['battery_service']
      });

      setStatus('connected');
      setIsSimulated(false);
      setError(null);
      
      device.addEventListener('gattserverdisconnected', () => {
        setStatus('disconnected');
      });

    } catch (err: any) {
      console.error("Bluetooth connection failed:", err);
      
      if (err.name === 'NotFoundError') {
        setError({
          type: 'cancelled',
          message: 'Device selection cancelled or no device found.',
          action: 'The browser could not see the device.',
          steps: ['Ensure "PharmaSafe-Box" is powered on', 'Verify Bluetooth is enabled on your computer', 'Confirm the device is in pairing mode']
        });
      } else if (err.name === 'SecurityError' || err.name === 'NotAllowedError' || err.message.includes('permission')) {
        setError({
          type: 'denied',
          message: 'Bluetooth access permission was not granted.',
          action: 'The application is restricted from reaching your Bluetooth hardware.',
          steps: [
            'Click the "Lock" or "Tune" icon in the address bar and set Bluetooth to "Allow"',
            'Check your Operating System privacy settings (Settings > Privacy > Bluetooth)',
            'Ensure the PharmaSafe app has permission to access nearby devices'
          ]
        });
      } else if (err.name === 'NetworkError') {
        setError({
          type: 'range',
          message: 'Connection dropped during handshake.',
          action: 'The signal was lost or interrupted.',
          steps: ['Move closer to the pillbox (within 1 meter)', 'Check for wireless interference nearby', 'Ensure pillbox battery is not low']
        });
      } else if (err.name === 'NotSupportedError') {
        setError({
          type: 'unsupported',
          message: 'Bluetooth hardware protocol mismatch.',
          action: 'Your hardware or OS does not support this BLE profile.',
          steps: ['Update your Bluetooth drivers', 'Try a different computer or mobile device', 'Use Simulation Mode for this demo']
        });
      } else if (err.name === 'AbortError') {
        setError({
          type: 'pairing',
          message: 'The pairing process was interrupted.',
          action: 'The system or user halted the connection progress.',
          steps: ['Wait for the system dialog to stabilize', 'Do not click away while pairing', 'Restart the pillbox and try again']
        });
      } else {
        setError({
          type: 'unknown',
          message: err.message || 'Bluetooth hardware protocol error.',
          action: 'A low-level GATT error occurred.',
          steps: ['Restart your browser', 'Power cycle the pillbox', 'Toggle system Bluetooth off and on']
        });
      }
      setStatus('error');
    }
  };

  const startSimulation = () => {
    setStatus('connected');
    setIsSimulated(true);
    setError(null);
  };

  const disconnect = () => {
    setStatus('disconnected');
    setIsSimulated(false);
    setError(null);
  };

  const toggleCompartment = (key: 'morning' | 'afternoon' | 'night') => {
    setDeviceData(prev => ({
      ...prev,
      [key]: prev[key] === 'opened' ? 'closed' : 'opened',
      timestamp: new Date().toISOString()
    }));
  };

  const popBubble = (id: number) => {
    setDeviceData(prev => ({
      ...prev,
      blisterPack: prev.blisterPack.map(b => 
        b.id === id ? { ...b, status: 'broken', timestamp: new Date().toISOString() } : b
      ),
      timestamp: new Date().toISOString()
    }));
  };

  const setFaceStatus = (status: FaceVerificationStatus) => {
    setDeviceData(prev => ({ ...prev, faceStatus: status }));
  };

  return { 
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
  };
}
