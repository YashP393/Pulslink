import { useState, useMemo } from 'react'
import { ArrowLeft, Check, HeartPulse, MapPin, KeyRound, X, RotateCcw } from 'lucide-react'
import SiteHeader from './SiteHeader.jsx'
import { bloodGroups } from './data.js'
import './form-page.css'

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

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  return /^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''));
}

function validatePincode(pincode) {
  return /^\d{6}$/.test(pincode.trim());
}

function CustomCombobox({ name, options, value, onChange, placeholder, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const filteredOptions = options.filter(opt => opt.toLowerCase().includes((value || '').toLowerCase()));

  return (
    <div style={{ position: 'relative', width: '100%', marginTop: '6px' }}>
      <input
        type="text"
        name={name}
        value={value}
        onChange={(e) => { onChange(e.target.value); setIsOpen(true); }}
        onFocus={() => { if (!disabled) setIsOpen(true); }}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        style={{
          width: '100%', padding: '10px 12px',
          border: isOpen ? '1px solid #e56254' : '1px solid #cbd5e1',
          borderRadius: '6px', background: disabled ? '#f8fafc' : '#fff',
          cursor: disabled ? 'not-allowed' : 'text', outline: 'none', fontSize: '15px', color: '#334155'
        }}
      />
      {isOpen && filteredOptions.length > 0 && (
        <ul style={{
          position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #cbd5e1',
          borderRadius: '6px', marginTop: '4px', maxHeight: '210px', overflowY: 'auto', zIndex: 50, listStyle: 'none', padding: 0,
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
        }}>
          {filteredOptions.map(opt => (
            <li
              key={opt}
              onMouseDown={(e) => { e.preventDefault(); onChange(opt); setIsOpen(false); }}
              style={{ padding: '10px 12px', cursor: 'pointer', background: value === opt ? '#f8fafc' : '#fff', color: '#334155', borderBottom: '1px solid #f1f5f9', fontSize: '15px' }}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CustomSelect({ name, options, value, onChange, placeholder, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className={`custom-select ${disabled ? 'disabled' : ''}`} onBlur={() => setIsOpen(false)} tabIndex={disabled ? -1 : 0} style={{ position: 'relative', width: '100%', marginTop: '6px', outline: 'none' }}>
      <input type="hidden" name={name} value={value} />
      <div onClick={() => !disabled && setIsOpen(!isOpen)} style={{ padding: '10px 12px', border: isOpen ? '1px solid #e56254' : '1px solid #cbd5e1', borderRadius: '6px', background: disabled ? '#f8fafc' : '#fff', cursor: disabled ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '42px' }}>
        <span style={{ color: value ? '#334155' : '#94a3b8', fontSize: '15px' }}>{value || placeholder}</span>
      </div>
      {isOpen && (
        <ul style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', marginTop: '4px', maxHeight: '210px', overflowY: 'auto', zIndex: 50, listStyle: 'none', padding: 0, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}>
          {options.map(opt => (
            <li key={opt} onMouseDown={(e) => { e.preventDefault(); onChange(opt); setIsOpen(false); }} style={{ padding: '10px 12px', cursor: 'pointer', background: value === opt ? '#f8fafc' : '#fff', color: '#334155', borderBottom: '1px solid #f1f5f9' }}>{opt}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestPage({ switchToHome, onEmergencySubmit }) {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [isResendingOtp, setIsResendingOtp] = useState(false)

  const [blood, setBlood] = useState('O+')
  const [selectedState, setSelectedState] = useState('')
  const [selectedCity, setSelectedCity] = useState('')
  const [selectedArea, setSelectedArea] = useState('')

  const [showOtpModal, setShowOtpModal] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [pendingPayload, setPendingPayload] = useState(null)
  const [otpError, setOtpError] = useState('')
  const [otpSuccessNotice, setOtpSuccessNotice] = useState('')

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

  async function requestOtpEmail(email) {
    const response = await fetch(`${API_BASE}/api/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: 'Emergency Blood Request' })
    });

    const rawText = await response.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(`Backend error (${response.status}). Make sure node server.js is running on port 5000.`);
    }

    if (!response.ok) throw new Error(data.message || 'Could not send verification OTP.');
    return data;
  }

  async function handleFormSubmit(event) {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)
    const patientName = (formData.get('patientName') || '').trim();
    const hospital = (formData.get('hospital') || '').trim();
    const pincode = (formData.get('pincode') || '').trim();
    const contactPhone = (formData.get('contactPhone') || '').replace(/\D/g, '');
    const contactEmail = (formData.get('contactEmail') || '').trim().toLowerCase();

    if (patientName.length < 2) {
      setError('Please enter a valid Patient Name (at least 2 characters).');
      return;
    }
    if (hospital.length < 3) {
      setError('Please enter a valid Hospital / Clinic Name.');
      return;
    }
    if (!selectedState || !selectedCity || !selectedArea) {
      setError('Please select complete State, City, and Area details.');
      return;
    }
    if (!validatePincode(pincode)) {
      setError('Please enter a valid 6-digit Indian PIN code (e.g. 380008).');
      return;
    }
    if (!validatePhone(contactPhone)) {
      setError('Please enter a valid 10-digit mobile phone number starting with 6-9.');
      return;
    }
    if (!validateEmail(contactEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const payload = {
      patientName,
      blood,
      hospital,
      state: selectedState.trim(),
      city: selectedCity.trim(),
      area: selectedArea.trim(),
      pincode,
      contactPhone,
      contactEmail
    }

    setIsSubmitting(true)

    try {
      await requestOtpEmail(payload.contactEmail);
      setPendingPayload(payload)
      setOtpCode('')
      setOtpError('')
      setOtpSuccessNotice('')
      setShowOtpModal(true)
    } catch (err) {
      setError(err.message || 'Could not send verification code.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendOtp() {
    if (!pendingPayload?.contactEmail) return;
    setIsResendingOtp(true);
    setOtpError('');
    setOtpSuccessNotice('');
    try {
      await requestOtpEmail(pendingPayload.contactEmail);
      setOtpCode('');
      setOtpSuccessNotice('A new 6-digit OTP code has been sent to your email.');
    } catch (err) {
      setOtpError(err.message || 'Failed to resend OTP.');
    } finally {
      setIsResendingOtp(false);
    }
  }

  async function handleVerifyAndSubmit() {
    setOtpError('');
    setOtpSuccessNotice('');
    const cleanOtp = String(otpCode || '').replace(/\D/g, '').trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError('Please enter a valid 6-digit numeric OTP code.');
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const finalPayload = {
        ...pendingPayload,
        contactEmail: pendingPayload.contactEmail.trim().toLowerCase(),
        otp: cleanOtp
      };

      const response = await fetch(`${API_BASE}/api/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalPayload)
      });

      const rawText = await response.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Server returned non-JSON response (${response.status}). Restart node server.js and try again.`);
      }

      if (!response.ok) {
        throw new Error(data.error || data.message || 'OTP verification failed.');
      }

      if (data.noDonors) {
        setShowOtpModal(false);
        onEmergencySubmit({
          ...pendingPayload,
          noDonors: true
        });
        return;
      }

      const savedEmergency = {
        ...pendingPayload,
        _id: data.request._id,
        expiresAt: data.request.expiresAt,
        status: data.request.status
      };

      localStorage.setItem('pulselink_active_emergency', JSON.stringify(savedEmergency));
      setShowOtpModal(false);
      onEmergencySubmit(savedEmergency);
    } catch (err) {
      setOtpError(err.message || 'Could not verify OTP. Please try again.');
    } finally {
      setIsVerifyingOtp(false);
    }
  }

  return (
    <div className="app-shell">
      <SiteHeader activePage="request" />
      <main className="form-page">
        <button className="form-back-link" onClick={switchToHome} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <ArrowLeft size={16} /> Back to home
        </button>

        <section className="form-card" style={{ maxWidth: '650px' }}>
          <span className="form-icon"><HeartPulse size={22} /></span>
          <span className="section-kicker">EMERGENCY BROADCAST</span>
          <h1>Request <em>Blood</em></h1>
          <p className="form-intro">Broadcast an emergency request to verified local donors matching your location. You can check status or reopen anytime using your attendant phone number.</p>

          <form className="page-form" onSubmit={handleFormSubmit} noValidate>
            <label>Patient Name * <input name="patientName" required placeholder="Full patient name" /></label>

            <div style={{ display: 'flex', flexDirection: 'column', marginBottom: '15px' }}>
              <label>Blood Group Needed *</label>
              <CustomSelect name="blood" options={bloodGroups.slice(1)} value={blood} onChange={setBlood} placeholder="Select Blood Group" />
            </div>

            <label>Hospital / Clinic Name * <input name="hospital" required placeholder="Hospital name & ward number" /></label>

            <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px', marginTop: '15px', marginBottom: '15px', background: '#fafafa' }}>
              <legend style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px', color: '#e56254', padding: '0 8px' }}>
                <MapPin size={16} /> Hospital Location Details
              </legend>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '10px' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <label>State *</label>
                  <CustomCombobox name="state" options={availableStates} value={selectedState} onChange={(val) => { setSelectedState(val); setSelectedCity(''); setSelectedArea(''); }} placeholder="Type or select State" />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <label>City *</label>
                  <CustomCombobox name="city" disabled={!selectedState} options={availableCities} value={selectedCity} onChange={(val) => { setSelectedCity(val); setSelectedArea(''); }} placeholder="Type or select City" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <label>Area / Locality *</label>
                  <CustomCombobox name="area" disabled={!selectedCity} options={availableAreas} value={selectedArea} onChange={setSelectedArea} placeholder="Type or select Area" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <label>Pincode *</label>
                  <input name="pincode" maxLength={6} required placeholder="e.g. 380008" style={{ marginTop: '6px', height: '42px' }} />
                </div>
              </div>
            </fieldset>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '15px' }}>
              <label>Attendant Contact Phone * <input type="tel" name="contactPhone" maxLength={10} required placeholder="9876543210" /></label>
              <label>Attendant Contact Email * <input type="email" name="contactEmail" required placeholder="attendant@gmail.com" /></label>
            </div>

            {error && (
              <div style={{ color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '14px 16px', borderRadius: '8px', fontSize: '14px', lineHeight: 1.55, marginBottom: '16px', fontWeight: 500 }}>
                {error}
              </div>
            )}

            <button className="primary-button" type="submit" disabled={isSubmitting} style={{ opacity: isSubmitting ? 0.7 : 1 }}>
              {isSubmitting ? 'Sending OTP Code...' : 'Verify Email & Request Blood'} <Check size={17} />
            </button>
          </form>
        </section>
      </main>

      {/* OTP Modal */}
      {showOtpModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ background: '#fff', padding: '30px', borderRadius: '14px', maxWidth: '420px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', position: 'relative' }}>
            <button onClick={() => setShowOtpModal(false)} style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
              <X size={20} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{ background: '#fef2f2', color: '#dc2626', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                <KeyRound size={24} />
              </div>
              <h3 style={{ margin: '0 0 6px', color: '#0f172a' }}>Confirm Emergency Request</h3>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
                Enter the 6-digit OTP code sent to <strong>{pendingPayload?.contactEmail}</strong>.
              </p>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, '')); setOtpError(''); setOtpSuccessNotice(''); }}
              placeholder="123456"
              style={{ width: '100%', padding: '12px', fontSize: '24px', letterSpacing: '8px', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '8px', marginBottom: '12px', outline: 'none' }}
            />

            {otpError && <p style={{ color: '#dc2626', fontSize: '13px', textAlign: 'center', marginBottom: '12px' }}>{otpError}</p>}
            {otpSuccessNotice && <p style={{ color: '#15803d', fontSize: '13px', textAlign: 'center', marginBottom: '12px' }}>{otpSuccessNotice}</p>}

            <button
              onClick={handleVerifyAndSubmit}
              disabled={isVerifyingOtp}
              style={{ width: '100%', padding: '12px', background: '#e56254', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer', opacity: isVerifyingOtp ? 0.7 : 1 }}
            >
              {isVerifyingOtp ? 'Verifying & Starting Emergency...' : 'Verify OTP & Find Donors'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '14px' }}>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResendingOtp || isVerifyingOtp}
                style={{ background: 'none', border: 'none', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <RotateCcw size={13} />
                {isResendingOtp ? 'Sending new OTP...' : 'Resend OTP code'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RequestPage