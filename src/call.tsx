import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from './components/ui/dialog';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, SwitchCamera } from 'lucide-react';
import { getSocket } from './socket';
import { useAuth } from './auth';
import { api } from './api';

export type CallStatus = 'outgoing' | 'incoming' | 'active';

interface CallState {
  status: CallStatus;
  peerId: string;
  peerName: string;
  conversationId: string | null;
}

interface CallContextValue {
  call: CallState | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  audioMuted: boolean;
  videoOff: boolean;
  startCall: (conversationId: string, peerId: string, peerName: string) => Promise<void>;
  acceptCall: () => Promise<void>;
  declineCall: () => void;
  endCall: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  switchCamera: () => Promise<void>;
}

const CallContext = createContext<CallContextValue | null>(null);

const FALLBACK_RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

async function loadRtcConfig(): Promise<RTCConfiguration> {
  const config = await api.iceServers().catch(() => null);
  return config?.iceServers?.length ? config : FALLBACK_RTC_CONFIG;
}

export function CallProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [call, setCall] = useState<CallState | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [audioMuted, setAudioMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const callRef = useRef<CallState | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  callRef.current = call;

  const cleanup = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    pendingIce.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setAudioMuted(false);
    setVideoOff(false);
  }, []);

  const createPeer = useCallback(async (peerId: string) => {
    const pc = new RTCPeerConnection(await loadRtcConfig());
    pcRef.current = pc;

    localStreamRef.current?.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current!));

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        getSocket().emit('call:signal', { toUserId: peerId, data: { type: 'candidate', candidate: e.candidate } });
      }
    };
    pc.ontrack = (e) => {
      setRemoteStream(e.streams[0] ?? null);
    };
    return pc;
  }, []);

  const resetCall = useCallback(() => {
    cleanup();
    setCall(null);
  }, [cleanup]);

  const startCall = useCallback(
    async (conversationId: string, peerId: string, peerName: string) => {
      if (callRef.current) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        setLocalStream(stream);
        const pc = await createPeer(peerId);
        await pc.setLocalDescription(); // gathers initial candidates via onicecandidate
        setCall({ status: 'outgoing', peerId, peerName, conversationId });
        getSocket().emit('call:invite', { toUserId: peerId, conversationId });
      } catch {
        toast.error('Camera/microphone unavailable');
        resetCall();
      }
    },
    [createPeer, resetCall]
  );

  const acceptCall = useCallback(async () => {
    const current = callRef.current;
    if (!current || current.status !== 'incoming') return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setLocalStream(stream);
      await createPeer(current.peerId);
      getSocket().emit('call:accept', { toUserId: current.peerId, conversationId: current.conversationId });
      setCall({ ...current, status: 'active' });
    } catch {
      toast.error('Camera/microphone unavailable');
      resetCall();
    }
  }, [createPeer, resetCall]);

  const declineCall = useCallback(() => {
    const current = callRef.current;
    if (current?.status === 'incoming') {
      getSocket().emit('call:reject', { toUserId: current.peerId, conversationId: current.conversationId });
    }
    resetCall();
  }, [resetCall]);

  const endCall = useCallback(() => {
    const current = callRef.current;
    if (current) {
      getSocket().emit('call:end', { toUserId: current.peerId, conversationId: current.conversationId });
    }
    resetCall();
  }, [resetCall]);

  const toggleAudio = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setAudioMuted(!track.enabled);
    }
  }, []);

  const toggleVideo = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setVideoOff(!track.enabled);
    }
  }, []);

  const switchCamera = useCallback(async () => {
    const pc = pcRef.current;
    const currentStream = localStreamRef.current;
    const oldTrack = currentStream?.getVideoTracks()[0];
    if (!pc || !currentStream || !oldTrack) return;

    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((d) => d.kind === 'videoinput');
    if (cameras.length < 2) {
      toast('No other camera available');
      return;
    }

    const currentDeviceId = oldTrack.getSettings().deviceId;
    const currentIndex = cameras.findIndex((d) => d.deviceId === currentDeviceId);
    const nextIndex = currentIndex === -1 ? 1 : (currentIndex + 1) % cameras.length;
    const nextCamera = cameras[nextIndex];
    if (!nextCamera || nextCamera.deviceId === currentDeviceId) return;

    let newStream: MediaStream;
    try {
      newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: nextCamera.deviceId } },
        audio: false,
      });
    } catch {
      try {
        newStream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { ideal: nextCamera.deviceId } },
          audio: false,
        });
      } catch {
        toast.error('Could not access camera');
        return;
      }
    }

    const newTrack = newStream.getVideoTracks()[0];
    if (!newTrack) {
      newStream.getTracks().forEach((t) => t.stop());
      return;
    }
    newTrack.enabled = oldTrack.enabled;
    newStream.getTracks().filter((t) => t !== newTrack).forEach((t) => t.stop());

    const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
    if (!sender) {
      newTrack.stop();
      return;
    }

    try {
      await sender.replaceTrack(newTrack);
      const nextStream = new MediaStream([...currentStream.getAudioTracks(), newTrack]);
      localStreamRef.current = nextStream;
      setLocalStream(nextStream);
      oldTrack.stop();
    } catch {
      newTrack.stop();
      toast.error('Could not switch camera');
    }
  }, []);

  // Socket listeners for signaling + call lifecycle
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    const flushIce = async (pc: RTCPeerConnection) => {
      while (pendingIce.current.length) {
        await pc.addIceCandidate(pendingIce.current.shift()!);
      }
    };

    const onIncoming = (payload: { fromUserId: string; fromName: string; conversationId: string | null }) => {
      if (callRef.current) {
        getSocket().emit('call:reject', { toUserId: payload.fromUserId, conversationId: payload.conversationId });
        return;
      }
      setCall({ status: 'incoming', peerId: payload.fromUserId, peerName: payload.fromName, conversationId: payload.conversationId });
    };

    const onAccepted = async (payload: { fromUserId: string; conversationId: string | null }) => {
      const current = callRef.current;
      const pc = pcRef.current;
      if (!current || current.status !== 'outgoing' || current.peerId !== payload.fromUserId || !pc) return;
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      getSocket().emit('call:signal', { toUserId: payload.fromUserId, data: { type: 'offer', sdp: offer } });
      setCall({ ...current, status: 'active', conversationId: payload.conversationId ?? current.conversationId });
    };

    const onSignal = async (payload: { fromUserId: string; data: any }) => {
      const pc = pcRef.current;
      const current = callRef.current;
      if (!pc || !current || current.peerId !== payload.fromUserId) return;
      const data = payload.data;
      try {
        if (data.type === 'offer') {
          await pc.setRemoteDescription(data.sdp);
          await flushIce(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          getSocket().emit('call:signal', { toUserId: payload.fromUserId, data: { type: 'answer', sdp: answer } });
        } else if (data.type === 'answer') {
          await pc.setRemoteDescription(data.sdp);
          await flushIce(pc);
        } else if (data.type === 'candidate') {
          if (pc.remoteDescription) await pc.addIceCandidate(data.candidate);
          else pendingIce.current.push(data.candidate);
        }
      } catch (e) {
        console.error('signaling error', e);
      }
    };

    const onEnded = (payload: { fromUserId: string }) => {
      if (callRef.current?.peerId === payload.fromUserId) {
        toast('Call ended');
        resetCall();
      }
    };

    const onRejected = (payload: { fromUserId: string }) => {
      if (callRef.current?.peerId === payload.fromUserId) {
        toast.error(`${callRef.current.peerName} declined the call`);
        resetCall();
      }
    };

    socket.on('call:incoming', onIncoming);
    socket.on('call:accepted', onAccepted);
    socket.on('call:signal', onSignal);
    socket.on('call:ended', onEnded);
    socket.on('call:rejected', onRejected);

    return () => {
      socket.off('call:incoming', onIncoming);
      socket.off('call:accepted', onAccepted);
      socket.off('call:signal', onSignal);
      socket.off('call:ended', onEnded);
      socket.off('call:rejected', onRejected);
    };
  }, [user, resetCall]);

  // Loop the right ringtone: incoming sound while a call rings in,
  // ongoing (ringback) sound while our outgoing call is still ringing
  useEffect(() => {
    const incoming = new Audio('/incoming-call-sound.mp3');
    const ongoing = new Audio('/ongoing-call-sound.mp3');
    incoming.loop = true;
    ongoing.loop = true;

    const stopAll = () => {
      incoming.pause();
      ongoing.pause();
      incoming.currentTime = 0;
      ongoing.currentTime = 0;
    };

    if (call?.status === 'incoming') {
      incoming.play().catch(() => {});
    } else if (call?.status === 'outgoing') {
      ongoing.play().catch(() => {});
    } else {
      stopAll();
    }
    return stopAll;
  }, [call?.status]);

  // Warn before leaving mid-call
  useEffect(() => {
    if (!call || call.status !== 'active') return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [call]);

  const value: CallContextValue = {
    call,
    localStream,
    remoteStream,
    audioMuted,
    videoOff,
    startCall,
    acceptCall,
    declineCall,
    endCall,
    toggleAudio,
    toggleVideo,
    switchCamera,
  };

  return (
    <CallContext.Provider value={value}>
      {children}
      <IncomingCallDialog />
      <CallOverlay />
    </CallContext.Provider>
  );
}

function IncomingCallDialog() {
  const { call, acceptCall, declineCall } = useCall();
  const [minimized, setMinimized] = useState(false);
  const incoming = call?.status === 'incoming';
  const open = incoming && !minimized;

  useEffect(() => {
    if (!incoming) setMinimized(false);
  }, [incoming]);

  if (!incoming) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => { if (!next) setMinimized(true); }}>
        <DialogContent className="w-80 max-w-[calc(100vw-2rem)]">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center animate-pulse">
              <Video size={26} />
            </div>
            <DialogTitle className="text-lg font-semibold text-zinc-900">Incoming video call</DialogTitle>
            <DialogDescription className="text-sm text-zinc-500">
              {call?.peerName ?? ''} is calling you
            </DialogDescription>
            <div className="flex gap-3 mt-4">
              <button
                onClick={declineCall}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-600 text-white text-sm font-medium hover:bg-red-500 transition-colors"
              >
                <PhoneOff size={16} /> Decline
              </button>
              <button
                onClick={acceptCall}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors"
              >
                <Phone size={16} /> Accept
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {minimized && (
        <div className="fixed bottom-4 right-4 z-50 w-72 rounded-xl bg-white shadow-2xl border border-zinc-200 p-4">
          <button
            onClick={() => setMinimized(false)}
            className="w-full flex items-center gap-3 text-left"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center animate-pulse shrink-0">
              <Video size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 truncate">Incoming video call</p>
              <p className="text-xs text-zinc-500 truncate">{call.peerName} is calling you</p>
            </div>
          </button>
          <div className="flex gap-2 mt-3">
            <button
              onClick={declineCall}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-red-600 text-white text-sm font-medium hover:bg-red-500 transition-colors"
            >
              <PhoneOff size={14} /> Decline
            </button>
            <button
              onClick={acceptCall}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors"
            >
              <Phone size={14} /> Accept
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function CallOverlay() {
  const { call, localStream, remoteStream, audioMuted, videoOff, endCall, toggleAudio, toggleVideo, switchCamera } = useCall();
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localRef.current && localStream) localRef.current.srcObject = localStream;
  }, [localStream]);
  useEffect(() => {
    if (remoteRef.current && remoteStream) remoteRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  if (!call || call.status === 'incoming') return null;

  const connecting = call.status === 'outgoing' || !remoteStream;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex items-center justify-center">
      {remoteStream ? (
        <video ref={remoteRef} autoPlay playsInline className="w-full h-full object-cover" />
      ) : (
        <div className="flex flex-col items-center gap-3 text-zinc-300">
          <div className="w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center text-3xl font-semibold">
            {call.peerName.slice(0, 1).toUpperCase()}
          </div>
          <p className="text-lg">{connecting ? 'Connecting…' : call.peerName}</p>
        </div>
      )}

      {localStream && (
        <video
          ref={localRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-28 right-3 sm:bottom-24 sm:right-4 w-28 h-20 sm:w-40 sm:h-28 rounded-xl object-cover border-2 border-white/20 shadow-lg"
        />
      )}

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 sm:gap-3 px-4">
        <button
          onClick={toggleAudio}
          title={audioMuted ? 'Unmute' : 'Mute'}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-zinc-800 text-white flex items-center justify-center hover:bg-zinc-700 transition-colors"
        >
          {audioMuted ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        <button
          onClick={toggleVideo}
          title={videoOff ? 'Camera on' : 'Camera off'}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-zinc-800 text-white flex items-center justify-center hover:bg-zinc-700 transition-colors"
        >
          {videoOff ? <VideoOff size={20} /> : <Video size={20} />}
        </button>
        <button
          onClick={() => void switchCamera()}
          title="Switch camera"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-zinc-800 text-white flex items-center justify-center hover:bg-zinc-700 transition-colors"
        >
          <SwitchCamera size={20} />
        </button>
        <button
          onClick={endCall}
          title="End call"
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-500 transition-colors"
        >
          <PhoneOff size={22} />
        </button>
      </div>

      <p className="absolute top-4 left-1/2 -translate-x-1/2 text-sm text-zinc-400">
        {call.peerName} · {connecting ? 'connecting' : 'connected'}
      </p>
    </div>
  );
}

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used within CallProvider');
  return ctx;
}
