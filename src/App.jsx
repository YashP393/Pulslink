import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  BellRing,
  Calendar,
  Check,
  Clock,
  Droplet,
  HeartPulse,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  User,
  X,
  AlertTriangle
} from 'lucide-react'
import SiteHeader from './SiteHeader.jsx'
import RequestPage from './RequestPage.jsx'
import DonatePage from './DonatePage.jsx'
import AdminDashboard from './AdminDashboard.jsx'
import { bloodGroups } from './data.js'

const API_BASE = `http://${window.location.hostname}:5000`;

const locationHierarchy = {
  "Andaman and Nicobar Islands": { "Port Blair": [] },
  "Andhra Pradesh": { "Visakhapatnam": [], "Vijayawada": [], "Guntur": [], "Tirupati": [] },
  "Arunachal Pradesh": { "Itanagar": [], "Tawang": [] },
  "Assam": { "Guwahati": ["Dispur", "Paltan Bazaar", "Beltola"], "Silchar": [], "Dibrugarh": [] },
  "Bihar": { "Patna": ["Kankarbagh", "Rajendra Nagar", "Boring Road"], "Gaya": [], "Muzaffarpur": [] },
  "Chandigarh": { "Chandigarh": ["Sector 17", "Sector 22", "Sector 35"] },
  "Chhattisgarh": { "Raipur": [], "Bhilai": [], "Bilaspur": [] },
  "Delhi": { "New Delhi": ["Connaught Place", "Hauz Khas", "Karol Bagh", "Dwarka", "Vasant Kunj", "Rohini"] },
  "Goa": { "Panaji": [], "Margao": [], "Vasco da Gama": [], "Mapusa": [] },
  "Gujarat": {
    "Ahmedabad": ["Bopal", "Chandkheda", "Gota", "Jagatpur", "Maninagar", "Narol", "Navrangpura", "Nikol", "Paldi", "Prahlad Nagar", "Satellite", "Sarkhej", "SG Highway", "Thaltej", "Vastrapur", "Vejalpur"],
    "Surat": ["Adajan", "Katargam", "Palsana", "Piplod", "Varachha", "Vesu"],
    "Vadodara": ["Alkapuri", "Fatehgunj", "Gotri", "Karelibaug", "Manjalpur"],
    "Rajkot": ["Amin Marg", "Kalawad Road", "Mota Mava", "Nana Mava"],
    "Jamnagar": ["Digvijay Plot", "Khodiyar Colony", "Patel Colony", "Saru Section Road"],
    "Bhavnagar": [], "Gandhinagar": [], "Junagadh": []
  },
  "Haryana": { "Gurugram": ["Cyber City", "Sohna Road", "DLF Phase 1"], "Faridabad": [], "Panipat": [] },
  "Himachal Pradesh": { "Shimla": [], "Dharamshala": [], "Manali": [] },
  "Jharkhand": { "Ranchi": [], "Jamshedpur": [], "Dhanbad": [] },
  "Karnataka": { "Bengaluru": ["Indiranagar", "Jayanagar", "Koramangala", "Marathahalli", "Whitefield"], "Mysuru": [], "Hubballi": [], "Mangaluru": [] },
  "Kerala": { "Thiruvananthapuram": [], "Kochi": ["Edappally", "Fort Kochi", "Kakkanad"], "Kozhikode": [] },
  "Madhya Pradesh": { "Bhopal": ["Arera Colony", "MP Nagar"], "Indore": ["Palasia", "Vijay Nagar"], "Gwalior": [], "Jabalpur": [] },
  "Maharashtra": {
    "Mumbai": ["Andheri", "Bandra", "Borivali", "Colaba", "Dadar", "Juhu", "Malad", "Powai", "Worli"],
    "Pune": ["Baner", "Hinjewadi", "Kharadi", "Kothrud", "Viman Nagar", "Wakad"],
    "Nagpur": [], "Nashik": [], "Thane": []
  },
  "Manipur": { "Imphal": [] },
  "Meghalaya": { "Shillong": [], "Cherrapunji": [] },
  "Mizoram": { "Aizawl": [] },
  "Nagaland": { "Kohima": [], "Dimapur": [] },
  "Odisha": { "Bhubaneswar": ["Patia", "Khandagiri"], "Cuttack": [], "Rourkela": [] },
  "Punjab": { "Ludhiana": [], "Amritsar": [], "Jalandhar": [] },
  "Rajasthan": { "Jaipur": ["Malviya Nagar", "Mansarovar", "Vaishali Nagar"], "Jodhpur": [], "Udaipur": [], "Kota": [] },
  "Sikkim": { "Gangtok": [] },
  "Tamil Nadu": { "Chennai": ["Adyar", "Anna Nagar", "T Nagar", "Velachery"], "Coimbatore": [], "Madurai": [] },
  "Telangana": { "Hyderabad": ["Banjara Hills", "Gachibowli", "Hitec City", "Jubilee Hills", "Kukatpally"], "Warangal": [] },
  "Tripura": { "Agartala": [] },
  "Uttar Pradesh": { "Lucknow": ["Gomti Nagar", "Hazratganj"], "Kanpur": [], "Noida": ["Sector 15", "Sector 62"], "Agra": [], "Varanasi": [] },
  "Uttarakhand": { "Dehradun": [], "Haridwar": [], "Rishikesh": [] },
  "West Bengal": { "Kolkata": ["Salt Lake", "New Town", "Howrah", "Park Street", "Ballygunge"], "Darjeeling": [], "Siliguri": [] }
};

const donorTones = ['rose', 'amber', 'blue', 'mint']

function formatDonor(donor, index) {
  return {
    ...donor,
    id: donor._id || donor.id,
    initial: (donor.name || 'D').trim().charAt(0).toUpperCase(),
    tone: donorTones[index % donorTones.length],
  }
}

function formatLastDonated(donor) {
  const rawDate = donor.lastDonationDate || donor.lastDonation || donor.lastDonated;
  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      const formatted = parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      return `Last donated: ${formatted}`;
    }
    return `Last donated: ${rawDate}`;
  }
  if (donor.donatedRecently === true || donor.donatedWithin90Days === true) {
    return 'Last donated: Within 90 days (Cleared)';
  }
  return 'Last donated: 90+ days ago';
}

function formatCountdown(secondsLeft) {
  const safe = Math.max(0, secondsLeft);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getViewFromUrl() {
  const path = window.location.pathname.toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);
  const queryView = (searchParams.get('view') || searchParams.get('path') || '').toLowerCase();

  if (path === '/admin' || queryView === 'admin') return 'admin';
  if (path === '/request' || queryView === 'request') return 'request';
  if (path === '/donate' || queryView === 'donate') return 'donate';
  return 'home';
}

function App() {
  const [currentView, setCurrentView] = useState(getViewFromUrl)
  const [searchFilters, setSearchFilters] = useState(null)
  const [pendingEmergency, setPendingEmergency] = useState(() => {
    try {
      const saved = localStorage.getItem('pulselink_active_emergency');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  })

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentView(getViewFromUrl());
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const switchView = (newView) => {
    const targetPath = newView === 'home' ? '/' : `/${newView}`;
    window.history.pushState({}, '', targetPath);
    setCurrentView(newView);
  };

  const clearPendingEmergency = () => {
    setPendingEmergency(null);
    localStorage.removeItem('pulselink_active_emergency');
  };

  const handleEmergencySubmit = (savedRequestPayload) => {
    if (!savedRequestPayload?._id || savedRequestPayload.noDonors) {
      clearPendingEmergency();
      setSearchFilters({
        blood: savedRequestPayload?.blood || 'All groups',
        state: savedRequestPayload?.state || '',
        city: savedRequestPayload?.city || '',
        area: savedRequestPayload?.area || ''
      });
    } else {
      setSearchFilters(null);
      setPendingEmergency(savedRequestPayload);
      localStorage.setItem('pulselink_active_emergency', JSON.stringify(savedRequestPayload));
    }

    switchView('home');

    setTimeout(() => {
      const el = document.getElementById('results');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  if (currentView === 'admin') return <AdminDashboard switchToHome={() => switchView('home')} />
  if (currentView === 'request') return <RequestPage switchToHome={() => switchView('home')} onEmergencySubmit={handleEmergencySubmit} />
  if (currentView === 'donate') return <DonatePage switchToHome={() => switchView('home')} />

  return (
    <HomePage
      switchToView={switchView}
      searchFilters={searchFilters}
      pendingEmergency={pendingEmergency}
      setPendingEmergency={setPendingEmergency}
      clearPendingEmergency={clearPendingEmergency}
    />
  );
}

function SearchCombobox({ options, value, onChange, placeholder, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const filteredOptions = options.filter(opt => opt.toLowerCase().includes((value || '').toLowerCase()));

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <input
        type="text"
        value={value}
        onChange={(e) => { onChange(e.target.value); setIsOpen(true); }}
        onFocus={() => { if (!disabled) setIsOpen(true); }}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        style={{
          width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1',
          borderRadius: '6px', background: disabled ? '#f8fafc' : '#fff', fontSize: '15px', color: '#334155', outline: 'none'
        }}
      />
      {isOpen && filteredOptions.length > 0 && (
        <ul style={{
          position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #cbd5e1',
          borderRadius: '6px', marginTop: '4px', maxHeight: '180px', overflowY: 'auto', zIndex: 50, listStyle: 'none', padding: 0,
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
        }}>
          <li onMouseDown={() => { onChange(''); setIsOpen(false); }} style={{ padding: '8px 12px', cursor: 'pointer', color: '#94a3b8', fontStyle: 'italic', borderBottom: '1px solid #f1f5f9' }}>All Locations</li>
          {filteredOptions.map(opt => (
            <li
              key={opt}
              onMouseDown={() => { onChange(opt); setIsOpen(false); }}
              style={{ padding: '8px 12px', cursor: 'pointer', background: value === opt ? '#f8fafc' : '#fff', color: '#334155', borderBottom: '1px solid #f1f5f9', fontSize: '14px' }}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HomePage({ switchToView, searchFilters, pendingEmergency, setPendingEmergency, clearPendingEmergency }) {
  const [donors, setDonors] = useState([])

  const [group, setGroup] = useState('All groups')
  const [selectedState, setSelectedState] = useState('')
  const [selectedCity, setSelectedCity] = useState('')
  const [selectedArea, setSelectedArea] = useState('')

  // Live 15-Minute Countdown State (in seconds)
  const [secondsRemaining, setSecondsRemaining] = useState(null)

  // Phone-Number Emergency Tracker & Reopen States
  const [phoneInput, setPhoneInput] = useState('')
  const [trackedRequest, setTrackedRequest] = useState(null)
  const [trackingError, setTrackingError] = useState('')
  const [reopenNotice, setReopenNotice] = useState('')
  const [isTracking, setIsTracking] = useState(false)
  const [isReopening, setIsReopening] = useState(false)

  const [alertSent, setAlertSent] = useState(false)
  const [alertCount, setAlertCount] = useState(1)
  const [alertedDonorIds, setAlertedDonorIds] = useState([])
  const [sendingAlertId, setSendingAlertId] = useState(null)
  const [donorError, setDonorError] = useState('')

  const isEmergencyFormFilled = Boolean(pendingEmergency);

  const availableStates = useMemo(() => Object.keys(locationHierarchy).sort(), []);
  const availableCities = useMemo(() => {
    const stateKey = Object.keys(locationHierarchy).find(k => k.toLowerCase() === selectedState.toLowerCase());
    return stateKey ? Object.keys(locationHierarchy[stateKey]).sort() : [];
  }, [selectedState]);
  const availableAreas = useMemo(() => {
    const stateKey = Object.keys(locationHierarchy).find(k => k.toLowerCase() === selectedState.toLowerCase());
    if (!stateKey) return [];
    const cityKey = Object.keys(locationHierarchy[stateKey]).find(k => k.toLowerCase() === selectedCity.toLowerCase());
    return cityKey ? [...locationHierarchy[stateKey][cityKey]].sort() : [];
  }, [selectedState, selectedCity]);

  const loadDonors = () => {
    fetch(`${API_BASE}/api/donors`)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load donors')
        return response.json()
      })
      .then((data) => {
        const formatted = data.map(formatDonor);
        setDonors(formatted);
        const verifiedAvailableCount = formatted.filter(d => d.verified && d.available).length;
        if (formatted.length > 0 && verifiedAvailableCount === 0) {
          setDonorError('All registered donors are currently awaiting Admin verification or marked unavailable.');
        } else {
          setDonorError('');
        }
      })
      .catch(() => setDonorError('there is issue loading donors.'))
  };

  useEffect(() => {
    loadDonors();
  }, []);

  useEffect(() => {
    if (searchFilters) {
      setGroup(searchFilters.blood || 'All groups');
      setSelectedState(searchFilters.state || '');
      setSelectedCity(searchFilters.city || '');
      setSelectedArea(searchFilters.area || '');
    }
  }, [searchFilters]);

  useEffect(() => {
    if (pendingEmergency) {
      setGroup(pendingEmergency.blood || 'All groups');
      setSelectedState(pendingEmergency.state || '');
      setSelectedCity(pendingEmergency.city || '');
      setSelectedArea(pendingEmergency.area || '');
      if (pendingEmergency.contactPhone) {
        setPhoneInput(pendingEmergency.contactPhone);
      }
    }
  }, [pendingEmergency]);

  // 1-Second Countdown Ticker + Auto-Expiry / Donor-Accept Sync
  useEffect(() => {
    if (!pendingEmergency) {
      setSecondsRemaining(null);
      return;
    }

    const expiryTimestamp = pendingEmergency.expiresAt
      ? new Date(pendingEmergency.expiresAt).getTime()
      : Date.now() + 15 * 60 * 1000;

    let hasTriggeredExpirySync = false;

    const updateTick = () => {
      const diffSeconds = Math.max(0, Math.ceil((expiryTimestamp - Date.now()) / 1000));
      setSecondsRemaining(diffSeconds);

      if (diffSeconds === 0 && !hasTriggeredExpirySync && pendingEmergency.contactPhone) {
        hasTriggeredExpirySync = true;
        fetch(`${API_BASE}/api/requests/track-phone/${pendingEmergency.contactPhone}`)
          .then((res) => res.ok ? res.json() : null)
          .then((data) => {
            if (data) {
              setTrackedRequest(data);
              clearPendingEmergency();
            }
          })
          .catch(() => {});
      }
    };

    updateTick();
    const timerInterval = setInterval(updateTick, 1000);

    const statusPoll = setInterval(() => {
      if (!pendingEmergency.contactPhone) return;
      fetch(`${API_BASE}/api/requests/track-phone/${pendingEmergency.contactPhone}`)
        .then((res) => res.ok ? res.json() : null)
        .then((data) => {
          if (!data) return;
          if (data.status === 'matched' || data.status === 'expired') {
            setTrackedRequest(data);
            clearPendingEmergency();
            loadDonors();
          }
        })
        .catch(() => {});
    }, 8000);

    return () => {
      clearInterval(timerInterval);
      clearInterval(statusPoll);
    };
  }, [pendingEmergency]);

  async function handleTrackByPhone(e) {
    e.preventDefault();
    setTrackingError('');
    setReopenNotice('');
    setTrackedRequest(null);

    const cleanPhone = phoneInput.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setTrackingError('Please enter a valid 10-digit attendant phone number.');
      return;
    }

    setIsTracking(true);
    try {
      const res = await fetch(`${API_BASE}/api/requests/track-phone/${cleanPhone}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not find emergency request.');

      setTrackedRequest(data);

      if (data.status === 'active' && !data.acceptedDonorId) {
        const restored = {
          _id: data._id,
          patientName: data.patientName,
          blood: data.blood,
          hospital: data.hospital,
          state: data.state,
          city: data.city,
          area: data.area,
          pincode: data.pincode,
          contactPhone: data.contactPhone,
          contactEmail: data.contactEmail,
          expiresAt: data.expiresAt,
          previousDonorIds: (data.previousDonorIds || []).map(String),
          status: data.status
        };
        setPendingEmergency(restored);
        localStorage.setItem('pulselink_active_emergency', JSON.stringify(restored));
      } else if (data.status === 'matched' || data.status === 'expired') {
        clearPendingEmergency();
      }
    } catch (err) {
      setTrackingError(err.message || 'Lookup failed.');
    } finally {
      setIsTracking(false);
    }
  }

  async function handleReopenWithPhone() {
    if (!trackedRequest?._id) return;
    const cleanPhone = phoneInput.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setTrackingError('Enter the 10-digit attendant phone number above to reopen.');
      return;
    }

    setIsReopening(true);
    setTrackingError('');
    setReopenNotice('');
    try {
      const res = await fetch(`${API_BASE}/api/requests/${trackedRequest._id}/reopen-by-phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactPhone: cleanPhone })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reopen emergency.');

      const refreshRes = await fetch(`${API_BASE}/api/requests/track-phone/${cleanPhone}`);
      const refreshedData = refreshRes.ok ? await refreshRes.json() : data.request;

      setTrackedRequest(refreshedData);
      setReopenNotice(data.message || 'Emergency request reopened.');
      setAlertedDonorIds([]);

      if (refreshedData.status === 'active' && !refreshedData.acceptedDonorId) {
        const reopened = {
          _id: refreshedData._id,
          patientName: refreshedData.patientName,
          blood: refreshedData.blood,
          hospital: refreshedData.hospital,
          state: refreshedData.state,
          city: refreshedData.city,
          area: refreshedData.area,
          pincode: refreshedData.pincode,
          contactPhone: refreshedData.contactPhone,
          contactEmail: refreshedData.contactEmail,
          expiresAt: refreshedData.expiresAt,
          previousDonorIds: (refreshedData.previousDonorIds || []).map(String),
          status: 'active'
        };
        setPendingEmergency(reopened);
        localStorage.setItem('pulselink_active_emergency', JSON.stringify(reopened));
      } else {
        clearPendingEmergency();
      }

      loadDonors();
    } catch (err) {
      setTrackingError(err.message || 'Could not reopen request.');
    } finally {
      setIsReopening(false);
    }
  }

  const previousDonorIdSet = useMemo(() => {
    const ids = pendingEmergency?.previousDonorIds || trackedRequest?.previousDonorIds || [];
    return new Set(ids.map(String));
  }, [pendingEmergency, trackedRequest]);

  const matchingDonors = useMemo(() => {
    return donors
      .filter((donor) => {
        if (!donor.available || !donor.verified) return false;

        const groupMatch = group === 'All groups' || donor.blood === group;
        const stateMatch = !selectedState || (donor.state && donor.state.toLowerCase() === selectedState.toLowerCase());

        return groupMatch && stateMatch;
      })
      .map((donor) => {
        const isPreviousDonor = previousDonorIdSet.has(String(donor._id || donor.id));
        const reqArea = selectedArea ? selectedArea.trim().toLowerCase() : '';
        const donorArea = donor.area ? donor.area.trim().toLowerCase() : '';

        const isExactArea = Boolean(
          reqArea && donorArea && (
            donorArea.includes(reqArea) ||
            reqArea.includes(donorArea) ||
            reqArea.split(/[\s,]+/).some(token => token.length > 2 && donorArea.includes(token)) ||
            donorArea.split(/[\s,]+/).some(token => token.length > 2 && reqArea.includes(token))
          )
        );

        const isExactCity = Boolean(selectedCity && donor.city && donor.city.toLowerCase() === selectedCity.toLowerCase());
        const isExactState = Boolean(selectedState && donor.state && donor.state.toLowerCase() === selectedState.toLowerCase());

        let matchTier = 4;
        let locationBadgeText = 'Available';

        if (isPreviousDonor) {
          matchTier = 99;
          locationBadgeText = 'Previous Donor';
        } else if (isExactArea) {
          matchTier = 1;
          locationBadgeText = 'Exact Area Match';
        } else if (isExactCity) {
          matchTier = 2;
          locationBadgeText = 'Same City';
        } else if (isExactState) {
          matchTier = 3;
          locationBadgeText = 'Same State';
        }

        return {
          ...donor,
          isPreviousDonor,
          matchTier,
          locationBadgeText
        };
      })
      .sort((a, b) => a.matchTier - b.matchTier);
  }, [donors, group, selectedState, selectedCity, selectedArea, previousDonorIdSet]);

  const eligibleDonorsToAlert = useMemo(
    () => matchingDonors.filter((d) => !d.isPreviousDonor),
    [matchingDonors]
  );

  async function sendAlert(donor) {
    if (!pendingEmergency?._id) {
      setDonorError('Request ID missing. Please submit the emergency request form first.');
      return;
    }

    if (donor.isPreviousDonor) {
      setDonorError(`${donor.name} is marked as Previous Donor on this request and cannot be re-alerted.`);
      return;
    }

    setSendingAlertId(donor.id);
    try {
      const response = await fetch(`${API_BASE}/api/requests/alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: pendingEmergency._id,
          donorId: donor._id || donor.id
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send the alert.');

      setAlertedDonorIds((prev) => [...prev, donor.id]);
      setAlertCount(1);
      setAlertSent(true);
    } catch (err) {
      setDonorError(err.message || 'Could not send the alert. Please try again.');
    } finally {
      setSendingAlertId(null);
    }
  }

  async function alertAllMatching() {
    if (eligibleDonorsToAlert.length === 0 || !pendingEmergency?._id) return;

    setSendingAlertId('ALL');
    try {
      const response = await fetch(`${API_BASE}/api/requests/alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: pendingEmergency._id,
          donorIds: eligibleDonorsToAlert.map((d) => d._id || d.id)
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send alert to all donors.');

      setAlertedDonorIds(eligibleDonorsToAlert.map((d) => d.id));
      setAlertCount(eligibleDonorsToAlert.length);
      setAlertSent(true);
    } catch (err) {
      setDonorError(err.message || 'Could not send alert to all donors.');
    } finally {
      setSendingAlertId(null);
    }
  }

  const handleExitEmergency = () => {
    setAlertedDonorIds([]);
    setTrackedRequest(null);
    clearPendingEmergency();
  };

  const isUnderTwoMins = secondsRemaining !== null && secondsRemaining <= 120;

  return (
    <div className="app-shell">
      <SiteHeader activePage="home" />

      <main id="top">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="pulse-dot" /> Live donor network <span className="eyebrow-line" />
            </div>
            <h1>Every minute<br /><em>matters.</em></h1>
            <p>When blood is needed urgently, PulseLink connects you to verified donors in your neighbourhood, right when it counts.</p>

            {/* Primary Actions: Each with its own clear header + button */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              marginTop: '24px',
              maxWidth: '520px'
            }}>
              <div style={{
                background: '#ffffff',
                border: '1px solid #fecaca',
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                boxShadow: '0 4px 12px rgba(229, 98, 84, 0.08)'
              }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Need Blood Urgently?</h3>
                  <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b', lineHeight: 1.4 }}>
                    Submit a request to alert verified nearby donors.
                  </p>
                </div>
                <button
                  className="primary-button"
                  onClick={() => switchToView('request')}
                  style={{ cursor: 'pointer', border: 'none', width: '100%', justifyContent: 'center' }}
                >
                  Request blood <ArrowUpRight size={17} />
                </button>
              </div>

              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)'
              }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Want to Save a Life?</h3>
                  <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b', lineHeight: 1.4 }}>
                    Register as a verified donor in your area.
                  </p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => switchToView('donate')}
                  style={{ cursor: 'pointer', width: '100%', justifyContent: 'center' }}
                >
                  I want to donate <Droplet size={17} />
                </button>
              </div>
            </div>

            {/* Already Submitted Emergency Tracker — placed right below both buttons */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '14px 16px',
              marginTop: '14px',
              maxWidth: '520px',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <span style={{ background: '#fef2f2', color: '#e56254', padding: '7px', borderRadius: '8px', display: 'inline-flex', flexShrink: 0 }}>
                  <Phone size={16} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#0f172a' }}>Already submitted an emergency request?</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Enter the attendant phone number to check status or reopen.</div>
                </div>
              </div>

              <form onSubmit={handleTrackByPhone} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="tel"
                  maxLength={10}
                  value={phoneInput}
                  onChange={(e) => { setPhoneInput(e.target.value.replace(/\D/g, '')); setTrackingError(''); }}
                  placeholder="10-digit phone"
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                    outline: 'none'
                  }}
                />
                <button
                  type="submit"
                  disabled={isTracking}
                  style={{
                    background: '#0f172a',
                    color: '#fff',
                    border: 'none',
                    padding: '9px 16px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '13.5px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {isTracking ? 'Checking...' : 'Check Status'}
                </button>
              </form>

              {trackingError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '8px 12px', borderRadius: '8px', fontSize: '12.5px', marginTop: '10px' }}>
                  {trackingError}
                </div>
              )}

              {reopenNotice && (
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', padding: '8px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, marginTop: '10px' }}>
                  {reopenNotice}
                </div>
              )}
            </div>

            <div className="trust-row" style={{ marginTop: '18px' }}>
              <ShieldCheck size={17} /><span>Verified donors</span><span className="trust-separator" /> <span>Real-time availability</span>
            </div>
          </div>

          <div className="hero-art" aria-label="Blood donation illustration">
            <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
            <div className="blood-drop"><Droplet size={140} fill="currentColor" strokeWidth={1.3} /></div>
            <div className="spark spark-one" /><div className="spark spark-two" /><div className="spark spark-three" />
          </div>
        </section>

        {/* Tracked Request Result Card (shown cleanly above Search Panel when a phone lookup succeeds) */}
        {trackedRequest && (
          <section style={{ maxWidth: '1120px', margin: '0 auto 20px', padding: '0 24px' }}>
            <div style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderLeft: `4px solid ${trackedRequest.status === 'matched' ? '#16a34a' : trackedRequest.status === 'expired' ? '#d97706' : '#e56254'}`,
              borderRadius: '10px',
              padding: '16px 20px',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '15px', color: '#0f172a' }}>
                    {trackedRequest.patientName} ({trackedRequest.blood}) &bull; {trackedRequest.contactPhone}
                  </strong>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    background: trackedRequest.status === 'matched' ? '#dcfce7' : trackedRequest.status === 'expired' ? '#fef3c7' : '#fef2f2',
                    color: trackedRequest.status === 'matched' ? '#15803d' : trackedRequest.status === 'expired' ? '#b45309' : '#e56254'
                  }}>
                    {trackedRequest.status === 'matched'
                      ? 'Closed — Donor Confirmed'
                      : trackedRequest.status === 'expired'
                      ? 'Terminated — No Donor Found (15m)'
                      : 'Active — Awaiting Donor'}
                  </span>
                </div>
                <button onClick={() => setTrackedRequest(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={16} />
                </button>
              </div>

              <div style={{ fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>
                <div><strong>Hospital:</strong> {trackedRequest.hospital}, {trackedRequest.area}, {trackedRequest.city}, {trackedRequest.state} - {trackedRequest.pincode}</div>
                <div>
                  <strong>Alerted Donors:</strong> {trackedRequest.alertedDonorIds?.length || 0} donor(s) notified
                  {trackedRequest.standbyDonorIds?.length > 0 && (
                    <span> &bull; <strong>Standby Queue:</strong> {trackedRequest.standbyDonorIds.length} backup donor(s) ready</span>
                  )}
                </div>

                {trackedRequest.acceptedDonorId && (
                  <div style={{ marginTop: '10px', padding: '12px 14px', background: '#dcfce7', borderRadius: '8px', color: '#15803d', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ fontWeight: 600 }}>
                      Confirmed Donor: <strong>{trackedRequest.acceptedDonorId.name}</strong> &bull; Phone: <a href={`tel:${trackedRequest.acceptedDonorId.phone}`} style={{ color: '#15803d', fontWeight: 800 }}>{trackedRequest.acceptedDonorId.phone}</a> ({trackedRequest.acceptedDonorId.area})
                    </div>
                    <button
                      onClick={handleReopenWithPhone}
                      disabled={isReopening}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #16a34a',
                        color: '#15803d',
                        padding: '7px 14px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '12.5px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <RotateCcw size={13} />
                      {isReopening
                        ? 'Reopening...'
                        : trackedRequest.standbyDonorIds?.length > 0
                        ? `Issue with donor? Promote Standby #1 (${trackedRequest.standbyDonorIds.length} ready)`
                        : 'Issue with previous donor? Reopen previous request'}
                    </button>
                  </div>
                )}

                {trackedRequest.status === 'expired' && (
                  <div style={{ marginTop: '10px', padding: '12px 14px', background: '#fffbeb', borderRadius: '8px', color: '#92400e', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ fontWeight: 600 }}>
                      No donor accepted within 15 minutes of submission, so an update email was sent and this request closed.
                    </div>
                    <button
                      onClick={handleReopenWithPhone}
                      disabled={isReopening}
                      style={{
                        background: '#d97706',
                        border: 'none',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '12.5px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <RotateCcw size={13} />
                      {isReopening ? 'Reopening...' : 'Reopen previous request'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="search-panel" id="find">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">FIND HELP NOW</span>
              <h2>Search available donors</h2>
            </div>
          </div>

          <div className="filters" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '12px', alignItems: 'flex-end' }}>
            <label className="filter-field" style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#64748b', marginBottom: '4px' }}>Blood group</span>
              <select value={group} onChange={(event) => setGroup(event.target.value)} style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff', fontSize: '15px', height: '42px', color: '#334155' }}>
                {bloodGroups.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#64748b', marginBottom: '4px' }}>State</label>
              <SearchCombobox options={availableStates} value={selectedState} onChange={(val) => { setSelectedState(val); setSelectedCity(''); setSelectedArea(''); }} placeholder="All states" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#64748b', marginBottom: '4px' }}>City</label>
              <SearchCombobox options={availableCities} disabled={!selectedState} value={selectedCity} onChange={(val) => { setSelectedCity(val); setSelectedArea(''); }} placeholder="All cities" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#64748b', marginBottom: '4px' }}>Area / Locality</label>
              <SearchCombobox options={availableAreas} disabled={!selectedCity} value={selectedArea} onChange={setSelectedArea} placeholder="All areas" />
            </div>

            <button className="search-button" onClick={() => document.getElementById('results').scrollIntoView({ behavior: 'smooth' })} style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Search size={18} /> Find donors
            </button>
          </div>

          {pendingEmergency && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '16px 20px', marginTop: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <strong style={{ color: '#dc2626', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={18} /> Emergency Mode Active
                  {pendingEmergency.contactPhone && (
                    <span style={{ background: '#fff', border: '1px solid #fca5a5', color: '#b91c1c', padding: '2px 10px', borderRadius: '6px', fontSize: '13px' }}>
                      Phone ID: {pendingEmergency.contactPhone}
                    </span>
                  )}
                </strong>
                <p style={{ margin: '4px 0 0', color: '#991b1b', fontSize: '14px' }}>
                  Need <strong>{pendingEmergency.blood}</strong> blood in <strong>{pendingEmergency.area}, {pendingEmergency.city}</strong> (Patient: {pendingEmergency.patientName}).
                </p>
              </div>

              {/* Right Side: Live 15-Minute Countdown Timer + Exit Button */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {secondsRemaining !== null && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: isUnderTwoMins ? '#dc2626' : '#ffffff',
                    color: isUnderTwoMins ? '#ffffff' : '#b91c1c',
                    border: '1px solid #fca5a5',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '14px',
                    fontVariantNumeric: 'tabular-nums',
                    boxShadow: '0 2px 6px rgba(220, 38, 38, 0.12)'
                  }}>
                    <Clock size={15} />
                    <span>{formatCountdown(secondsRemaining)} left</span>
                  </div>
                )}

                <button
                  onClick={handleExitEmergency}
                  style={{ background: '#fff', border: '1px solid #fca5a5', color: '#dc2626', padding: '8px 14px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
                >
                  Exit Emergency Mode ✕
                </button>
              </div>
            </div>
          )}

          <div className="results-head" id="results" style={{ marginTop: '30px' }}>
            <div>
              <h3>{matchingDonors.length} Donors Found</h3>
              <span>
                {isEmergencyFormFilled ? 'Matching verified donors ranked by proximity (previous donors marked)' : 'Showing available donors matching location scope'}
              </span>
            </div>
          </div>

          {matchingDonors.length > 0 && (
            <div
              className="donor-grid"
              style={{
                marginTop: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: '18px'
              }}
            >
              {matchingDonors.map((donor) => (
                <DonorCard
                  key={donor.id}
                  donor={donor}
                  showAlertBtn={isEmergencyFormFilled}
                  isAlerted={alertedDonorIds.includes(donor.id)}
                  isSending={sendingAlertId === donor.id}
                  onAlert={() => sendAlert(donor)}
                />
              ))}
            </div>
          )}

          {isEmergencyFormFilled && eligibleDonorsToAlert.length > 0 && (
            <div style={{ textAlign: 'center', marginTop: '30px', padding: '24px', background: '#fafafa', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ marginBottom: '6px', color: '#0f172a' }}>Need immediate assistance?</h3>
              <p style={{ color: '#64748b', marginBottom: '16px', fontSize: '14px' }}>
                Send an emergency alert notification to all {eligibleDonorsToAlert.length} eligible matching donor(s) (previous backed-out donors are automatically excluded).
              </p>
              <button
                onClick={alertAllMatching}
                disabled={sendingAlertId !== null || alertedDonorIds.length === eligibleDonorsToAlert.length}
                style={{
                  background: alertedDonorIds.length === eligibleDonorsToAlert.length ? '#16a34a' : '#e56254',
                  color: '#fff',
                  border: 'none',
                  padding: '12px 28px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: alertedDonorIds.length === eligibleDonorsToAlert.length ? 'default' : 'pointer',
                  fontSize: '15px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 6px -1px rgba(229, 98, 84, 0.3)'
                }}
              >
                <BellRing size={18} />
                {sendingAlertId === 'ALL'
                  ? 'Sending Alerts...'
                  : alertedDonorIds.length === eligibleDonorsToAlert.length
                  ? 'All Eligible Donors Alerted'
                  : `Alert All Matching Donors (${eligibleDonorsToAlert.length})`}
              </button>
            </div>
          )}

          {matchingDonors.length === 0 && (
            <div
              className="empty-state"
              style={{
                textAlign: 'center',
                padding: '44px 24px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                maxWidth: '580px',
                margin: '24px auto',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)'
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#fef2f2',
                  color: '#e56254',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px'
                }}
              >
                <Search size={22} />
              </div>
              <strong style={{ display: 'block', fontSize: '18px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                {donorError || 'No Available Donors Right Now'}
              </strong>
              <span style={{ display: 'block', margin: '0 auto 20px', fontSize: '14.5px', lineHeight: 1.6, color: '#475569', maxWidth: '460px' }}>
                {`We currently do not have any available ${group !== 'All groups' ? `${group} ` : ''}donors${selectedState ? ` in ${selectedState}` : ''}. Please kindly contact your nearest hospital blood bank directly for immediate assistance.`}
              </span>
              <button
                onClick={() => switchToView('request')}
                className="primary-button"
                style={{ cursor: 'pointer', border: 'none', margin: '0 auto', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                Submit New Request
              </button>
            </div>
          )}

          <div className="panel-footer">
            <span><ShieldCheck size={16} /> All donors are identity verified</span>
            <button className="location-button" onClick={() => switchToView('donate')} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              Register as a donor <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        <section className="how-section" id="how">
          <div className="how-title"><span className="section-kicker">HOW IT WORKS</span><h2>Help is closer<br />than you think.</h2></div>
          <div className="steps">
            <div className="step"><span>01</span><div><h3>Tell us what you need</h3><p>Share the blood group and location where support is needed.</p></div></div>
            <div className="step"><span>02</span><div><h3>We find a match</h3><p>Our live network surfaces available, verified donors nearby.</p></div></div>
            <div className="step"><span>03</span><div><h3>Make the connection</h3><p>Reach out directly and coordinate care with confidence.</p></div></div>
          </div>
        </section>
      </main>

      <footer>
        <div className="brand"><span className="brand-mark"><HeartPulse size={17} /></span><span>pulse<span>link</span></span></div>
        <span>Built for the moments that matter.</span>
        <span>© 2026 PulseLink</span>
      </footer>

      {alertSent && (
        <div className="toast">
          <span className="toast-check"><Check size={16} /></span>
          <div><strong>Alert sent successfully!</strong><span>Notified {alertCount} verified donor(s).</span></div>
          <button onClick={() => setAlertSent(false)} aria-label="Dismiss"><X size={16} /></button>
        </div>
      )}
    </div>
  )
}

function DonorCard({ donor, showAlertBtn, isAlerted, isSending, onAlert }) {
  const badgeStyles = {
    'Previous Donor': { bg: '#fef3c7', color: '#92400e', border: '#fcd34d', label: '• Previous Donor' },
    'Exact Area Match': { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0', label: '• Exact Area Match' },
    'Same City': { bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe', label: '• Same City' },
    'Same State': { bg: '#fef3c7', color: '#b45309', border: '#fde68a', label: '• Same State' },
    'Available': { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0', label: '• Available' }
  };

  const style = badgeStyles[donor.locationBadgeText] || badgeStyles['Available'];
  const isAreaMatch = donor.matchTier === 1;
  const isPrev = Boolean(donor.isPreviousDonor);
  const lastDonatedText = formatLastDonated(donor);

  return (
    <article
      className="donor-card"
      style={{
        background: isPrev ? '#fffbeb' : '#ffffff',
        border: isPrev ? '1px solid #fcd34d' : '1px solid #e2e8f0',
        borderTop: isPrev ? '3px solid #d97706' : isAreaMatch ? '3px solid #16a34a' : '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '20px',
        opacity: isPrev ? 0.85 : 1,
        boxShadow: isAreaMatch
          ? '0 6px 18px rgba(22, 163, 74, 0.08)'
          : '0 2px 10px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}
    >
      {/* Header: Avatar | Name + Status Pill | Blood Group Badge */}
      <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          background: isPrev ? '#fde68a' : '#fde8e5',
          color: isPrev ? '#92400e' : '#e56254',
          fontWeight: 800,
          fontSize: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {donor.initial}
        </div>

        <div style={{ minWidth: 0 }}>
          <h4 style={{
            margin: 0,
            fontSize: '16px',
            fontWeight: 700,
            color: '#0f172a',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {donor.name}
          </h4>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            marginTop: '4px',
            padding: '2px 9px',
            borderRadius: '999px',
            backgroundColor: style.bg,
            color: style.color,
            border: `1px solid ${style.border}`,
            fontSize: '11px',
            fontWeight: 700
          }}>
            {style.label}
          </span>
        </div>

        <span style={{
          background: '#fff1f0',
          color: '#e56254',
          border: '1px solid #fecdd3',
          borderRadius: '10px',
          padding: '6px 12px',
          fontWeight: 800,
          fontSize: '14px',
          lineHeight: 1
        }}>
          {donor.blood}
        </span>
      </div>

      {/* Body: Structured Info Rows */}
      <div style={{
        background: '#f8fafc',
        border: '1px solid #f1f5f9',
        borderRadius: '10px',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        fontSize: '12.5px',
        color: '#475569'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
            <MapPin size={14} style={{ color: isAreaMatch ? '#16a34a' : '#e56254', flexShrink: 0 }} />
            <span style={{ fontWeight: 700, color: isAreaMatch ? '#15803d' : '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {donor.area}, <span style={{ fontWeight: 500, color: '#64748b' }}>{donor.city}</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <User size={14} style={{ color: '#64748b' }} />
            <span style={{ color: '#334155', fontWeight: 600 }}>
              {donor.age} yrs &bull; {donor.gender}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', paddingTop: '8px', borderTop: '1px solid #e2e8f0' }}>
          <Calendar size={14} style={{ color: '#0284c7', flexShrink: 0 }} />
          <span style={{ color: '#0f172a', fontWeight: 600, fontSize: '12px' }}>
            {lastDonatedText}
          </span>
        </div>
      </div>

      {/* Footer: Verified Status + Emergency Alert Action */}
      <div style={{
        paddingTop: '12px',
        borderTop: '1px solid #f1f5f9',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '10px'
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#16a34a', fontSize: '12.5px', fontWeight: 700 }}>
          <ShieldCheck size={15} /> Verified Donor
        </span>

        {showAlertBtn && (
          isPrev ? (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 12px',
              borderRadius: '8px',
              backgroundColor: '#fef3c7',
              color: '#92400e',
              border: '1px solid #fcd34d',
              fontSize: '12px',
              fontWeight: 700
            }}>
              Previous Donor (Skip)
            </span>
          ) : (
            <button
              className="connect-button"
              onClick={onAlert}
              disabled={isAlerted || isSending}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isAlerted ? '#16a34a' : '#e56254',
                color: '#fff',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: isAlerted ? 'default' : 'pointer'
              }}
            >
              {isSending ? 'Sending...' : isAlerted ? 'Alert sent' : 'Alert donor'} <BellRing size={13} />
            </button>
          )
        )}
      </div>
    </article>
  )
}

export default App