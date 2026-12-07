import React, { useState } from 'react';
import { LocateFixed, Loader2, MapPin, ExternalLink } from 'lucide-react';
import { detectLiveLocation, isMobileDevice } from '../utils/locationHelper';

export default function LocationPickerBar({
  apiUrl,
  liveLocation,
  onLocationResolved,
  onClearPin
}) {
  const [isDetecting, setIsDetecting] = useState(false);
  const [locNote, setLocNote] = useState('');
  const [locError, setLocError] = useState('');

  if (!isMobileDevice()) return null;

  const handleDetect = async () => {
    setLocError('');
    setLocNote('');
    setIsDetecting(true);
    try {
      const result = await detectLiveLocation(apiUrl);
      onLocationResolved(result);
      if (result.note) setLocNote(result.note);
    } catch (err) {
      setLocError(err.message || 'Could not detect GPS location.');
    } finally {
      setIsDetecting(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={isDetecting}
        onClick={handleDetect}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] transition shadow-2xs"
      >
        {isDetecting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
        ) : (
          <LocateFixed className="w-3.5 h-3.5 text-[#C5A059]" />
        )}
        {isDetecting ? 'Detecting GPS...' : 'Use Live GPS Location'}
      </button>

      {locError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3 py-2 rounded-xl">
          {locError}
        </div>
      )}

      {locNote && (
        <div className="bg-[#F4EFE4] border border-[#D8CEB8] text-[#3B403D] text-[11px] px-3 py-2 rounded-xl">
          {locNote}
        </div>
      )}

      {liveLocation?.lat != null && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-3 py-2 rounded-xl flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium truncate">
            <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            Live GPS Pin ({Number(liveLocation.lat).toFixed(4)},{' '}
            {Number(liveLocation.lng).toFixed(4)})
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={
                liveLocation.mapUrl ||
                `https://www.google.com/maps?q=${liveLocation.lat},${liveLocation.lng}`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
            >
              View Map <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => {
                setLocNote('');
                onClearPin();
              }}
              className="text-rose-700 hover:underline font-semibold"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
