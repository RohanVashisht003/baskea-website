export function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Windows NT/i.test(ua)) return false;
  return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
}

function requestBrowserPosition(options) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GEOLOCATION_UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

export async function detectLiveLocation(apiUrl) {
  let position = null;
  let lastError = null;

  try {
    position = await requestBrowserPosition({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0
    });
  } catch (firstErr) {
    lastError = firstErr;
    if (firstErr?.code !== 1) {
      try {
        position = await requestBrowserPosition({
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 30000
        });
      } catch (secondErr) {
        lastError = secondErr;
      }
    }
  }

  if (!position?.coords) {
    if (lastError?.code === 1) {
      throw new Error(
        'Location permission denied. Please allow location access on your phone and try again.'
      );
    }
    if (lastError?.code === 3) {
      throw new Error(
        'GPS timed out. Make sure Location/GPS is turned on and try again.'
      );
    }
    throw new Error(
      'Could not read your phone GPS location. Please turn on Location services and try again.'
    );
  }

  const lat = Number(position.coords.latitude.toFixed(6));
  const lng = Number(position.coords.longitude.toFixed(6));
  const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  try {
    const res = await fetch(
      `${apiUrl}/api/location/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
    );
    const data = await res.json();
    if (res.ok && data?.success) {
      return {
        source: 'gps',
        note: 'Live GPS location detected! Please confirm your house/flat number.',
        address: data.address || '',
        landmark: data.landmark || '',
        city: data.city || '',
        pincode: data.pincode || '',
        liveLocation: data.liveLocation || { lat, lng, mapUrl }
      };
    }
  } catch {
    // Still return exact GPS pin even if reverse lookup fails
  }

  return {
    source: 'gps',
    note: 'Live GPS pin attached! Please enter your house/street details.',
    address: '',
    landmark: '',
    city: '',
    pincode: '',
    liveLocation: { lat, lng, mapUrl }
  };
}
