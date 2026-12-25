import { useState, useMemo, useEffect } from 'react'
import { ArrowLeft, Check, Droplet, FileCheck2, KeyRound, MapPin, RotateCcw, ShieldAlert, Upload, X } from 'lucide-react'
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

export default function DonatePage({ switchToHome }) {
  const [blood, setBlood] = useState('O+');
  const [gender, setGender] = useState('Male');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedArea, setSelectedArea] = useState('');

  // Returning Donor Auto-Check States
  const [phoneInput, setPhoneInput] = useState('');
  const [returningDonor, setReturningDonor] = useState(null);

  // Eligibility & Previous Donation States
  const [donatedPreviously, setDonatedPreviously] = useState(false);
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [medicalCertificate, setMedicalCertificate] = useState('');
  const [medicalCertificateName, setMedicalCertificateName] = useState('');
  const [healthDeclared, setHealthDeclared] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // OTP Modal States
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpSuccessNotice, setOtpSuccessNotice] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [pendingPayload, setPendingPayload] = useState(null);

  // Automatically check if phone belongs to an existing PulseLink donor
  useEffect(() => {
    const cleanPhone = phoneInput.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setReturningDonor(null);
      return;
    }

    let active = true;
    fetch(`${API_BASE}/api/donors/status/${cleanPhone}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setReturningDonor(data);
      })
      .catch(() => {
        if (active) setReturningDonor(null);
      });

    return () => {
      active = false;
    };
  }, [phoneInput]);

  const returningStatus = useMemo(() => {
    if (!returningDonor) return null;
    const daysSince = returningDonor.lastDonationDate
      ? Math.max(
          0,
          Math.floor((Date.now() - new Date(returningDonor.lastDonationDate).getTime()) / (1000 * 60 * 60 * 24))
        )
      : 999;
    return {
      daysSince,
      daysLeft: Math.max(0, 90 - daysSince)
    };
  }, [returningDonor]);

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

  const daysSinceDonation = useMemo(() => {
    if (!donatedPreviously || !lastDonationDate) return null;
    const diff = Date.now() - new Date(lastDonationDate).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }, [donatedPreviously, lastDonationDate]);

  const requiresMedicalCert = Boolean(
    donatedPreviously && lastDonationDate && daysSinceDonation !== null && daysSinceDonation < 90
  );

  function handleCertificateUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      setError('Medical certificate file must be smaller than 4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setMedicalCertificate(reader.result);
      setMedicalCertificateName(file.name);
      setError('');
    };
    reader.readAsDataURL(file);
  }

  async function requestOtpEmail(email) {
    const response = await fetch(`${API_BASE}/api/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: 'Donor Registration' })
    });

    const rawText = await response.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error('Backend did not respond properly. Ensure node server.js is running on port 5000.');
    }

    if (!response.ok) throw new Error(data.message || 'Could not send OTP.');
    return data;
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (returningDonor) return;
    setError('');
    setSuccessMsg('');

    const formData = new FormData(e.currentTarget);
    const name = (formData.get('name') || '').trim();
    const age = Number(formData.get('age'));
    const weight = Number(formData.get('weight'));
    const pincode = (formData.get('pincode') || '').trim();
    const phone = phoneInput.replace(/\D/g, '');
    const email = (formData.get('email') || '').trim().toLowerCase();

    if (name.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!age || age < 18 || age > 65) {
      setError('Donor age must be between 18 and 65 years.');
      return;
    }
    if (!weight || weight < 50) {
      setError('Minimum body weight required for blood donation is 50 kg.');
      return;
    }
    if (!selectedState || !selectedCity || !selectedArea) {
      setError('Please select State, City, and Area / Locality.');
      return;
    }
    if (!validatePincode(pincode)) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (!validatePhone(phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (donatedPreviously) {
      if (!lastDonationDate) {
        setError('Please select your previous blood donation date.');
        return;
      }
      if (daysSinceDonation < 0) {
        setError('Last donation date cannot be in the future.');
        return;
      }
      if (requiresMedicalCert && !medicalCertificate) {
        setError(`Since you donated ${daysSinceDonation} days ago (under 90 days), please upload a Doctor / Medical Fitness Certificate.`);
        return;
      }
    }

    if (!healthDeclared) {
      setError('Please confirm the basic health & safety declaration checkbox.');
      return;
    }

    const payload = {
      name,
      age,
      gender,
      weight,
      blood,
      state: selectedState.trim(),
      city: selectedCity.trim(),
      area: selectedArea.trim(),
      pincode,
      phone,
      email,
      donatedPreviously,
      lastDonationDate: donatedPreviously ? lastDonationDate : null,
      medicalCertificate: requiresMedicalCert ? medicalCertificate : '',
      medicalCertificateName: requiresMedicalCert ? medicalCertificateName : '',
      healthDeclared
    };

    setIsSubmitting(true);
    try {
      await requestOtpEmail(payload.email);
      setPendingPayload(payload);
      setOtpCode('');
      setOtpError('');
      setOtpSuccessNotice('');
      setShowOtpModal(true);
    } catch (err) {
      setError(err.message || 'Failed to initiate verification.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (!pendingPayload?.email) return;
    setIsResendingOtp(true);
    setOtpError('');
    setOtpSuccessNotice('');
    try {
      await requestOtpEmail(pendingPayload.email);
      setOtpCode('');
      setOtpSuccessNotice('A new 6-digit OTP code has been sent to your email.');
    } catch (err) {
      setOtpError(err.message || 'Failed to resend OTP.');
    } finally {
      setIsResendingOtp(false);
    }
  }

  async function handleVerifyAndRegister() {
    setOtpError('');
    setOtpSuccessNotice('');
    const cleanOtp = String(otpCode || '').replace(/\D/g, '').trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError('Please enter the 6-digit OTP code sent to your email.');
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await fetch(`${API_BASE}/api/donors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pendingPayload,
          email: pendingPayload.email.trim().toLowerCase(),
          otp: cleanOtp
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed.');

      setShowOtpModal(false);
      setSuccessMsg(data.message || 'Registration complete! Your profile is now in the Admin verification queue and will go live once verified.');
    } catch (err) {
      setOtpError(err.message || 'Verification failed.');
    } finally {
      setIsVerifyingOtp(false);
    }
  }

  const todayMaxDate = new Date().toISOString().split('T')[0];

  return (
    <div className="app-shell">
      <SiteHeader activePage="donate" />
      <main className="form-page">
        <button
          className="form-back-link"
          onClick={switchToHome}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
        >
          <ArrowLeft size={16} /> Back to home
        </button>

        <section className="form-card" style={{ maxWidth: '680px' }}>
          <span className="form-icon"><Droplet size={22} /></span>
          <span className="section-kicker">JOIN THE NETWORK</span>
          <h1>Register as a <em>Donor</em></h1>
          <p className="form-intro">Help save lives in your neighbourhood. Register once—after any donation, PulseLink enforces a safe 90-day cooldown and notifies you by email when you are active again.</p>

          {successMsg ? (
            <div style={{ background: '#dcfce7', border: '1px solid #bbf7d0', color: '#15803d', padding: '24px', borderRadius: '12px', textAlign: 'center' }}>
              <Check size={32} style={{ marginBottom: '8px' }} />
              <h3 style={{ margin: '0 0 8px' }}>Thank you for registering!</h3>
              <p style={{ margin: '0 0 18px', fontSize: '14px' }}>{successMsg}</p>
              <button className="primary-button" onClick={switchToHome} style={{ margin: '0 auto', border: 'none', cursor: 'pointer' }}>
                Return to Home
              </button>
            </div>
          ) : (
            <form className="page-form" onSubmit={handleFormSubmit} noValidate>
              {/* Contact Details First so Returning Donors get detected immediately */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <label>
                  Mobile Phone *
                  <input
                    type="tel"
                    name="phone"
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                    required
                    placeholder="9876543210"
                  />
                </label>
                <label>
                  Email Address *
                  <input type="email" name="email" disabled={Boolean(returningDonor)} required placeholder="donor@gmail.com" />
                </label>
              </div>

              {/* Returning Donor Automatic 90-Day Cooldown / Active Banner */}
              {returningDonor && returningStatus && (
                <div
                  style={{
                    marginBottom: '16px',
                    padding: '14px 16px',
                    borderRadius: '10px',
                    background: returningStatus.daysLeft > 0 ? '#fffbeb' : '#dcfce7',
                    border: returningStatus.daysLeft > 0 ? '1px solid #fde68a' : '1px solid #bbf7d0',
                    color: returningStatus.daysLeft > 0 ? '#92400e' : '#15803d',
                    fontSize: '13.5px',
                    lineHeight: 1.6
                  }}
                >
                  {returningStatus.daysLeft > 0 ? (
                    <>
                      <strong>Welcome back, {returningDonor.name}!</strong> You are already registered on PulseLink and donated <strong>{returningStatus.daysSince} days ago</strong>. Your profile will automatically become <strong>Active</strong> again in <strong>{returningStatus.daysLeft} days</strong> and we will notify you by email—no need to register or upload anything again.
                    </>
                  ) : (
                    <>
                      <strong>Welcome back, {returningDonor.name}!</strong> Your 90-day recovery window is complete and your <strong>{returningDonor.blood}</strong> donor profile is already <strong>Active</strong>—no need to register again.
                    </>
                  )}
                </div>
              )}

              <label>Full Name * <input name="name" disabled={Boolean(returningDonor)} required placeholder="Your full name" /></label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <label>
                  Blood Group *
                  <select
                    value={blood}
                    disabled={Boolean(returningDonor)}
                    onChange={(e) => setBlood(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', height: '42px', marginTop: '6px' }}
                  >
                    {bloodGroups.slice(1).map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </label>

                <label>
                  Age (18-65) *
                  <input type="number" name="age" min={18} max={65} disabled={Boolean(returningDonor)} required placeholder="23" />
                </label>

                <label>
                  Weight (min 50 kg) *
                  <input type="number" name="weight" min={50} max={200} disabled={Boolean(returningDonor)} required placeholder="58" />
                </label>
              </div>

              <div style={{ marginTop: '12px' }}>
                <label>
                  Gender *
                  <select
                    value={gender}
                    disabled={Boolean(returningDonor)}
                    onChange={(e) => setGender(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', height: '42px', marginTop: '6px' }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
              </div>

              {/* Location Details */}
              <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px', marginTop: '16px', marginBottom: '16px', background: '#fafafa' }}>
                <legend style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px', color: '#e56254', padding: '0 8px' }}>
                  <MapPin size={16} /> Residential Location
                </legend>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '8px' }}>
                  <div>
                    <label>State *</label>
                    <CustomCombobox
                      name="state"
                      disabled={Boolean(returningDonor)}
                      options={availableStates}
                      value={selectedState}
                      onChange={(val) => { setSelectedState(val); setSelectedCity(''); setSelectedArea(''); }}
                      placeholder="Select State"
                    />
                  </div>
                  <div>
                    <label>City *</label>
                    <CustomCombobox
                      name="city"
                      disabled={!selectedState || Boolean(returningDonor)}
                      options={availableCities}
                      value={selectedCity}
                      onChange={(val) => { setSelectedCity(val); setSelectedArea(''); }}
                      placeholder="Select City"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
                  <div>
                    <label>Area / Locality *</label>
                    <CustomCombobox
                      name="area"
                      disabled={!selectedCity || Boolean(returningDonor)}
                      options={availableAreas}
                      value={selectedArea}
                      onChange={setSelectedArea}
                      placeholder="Select Area"
                    />
                  </div>
                  <div>
                    <label>Pincode *</label>
                    <input name="pincode" maxLength={6} disabled={Boolean(returningDonor)} required placeholder="380008" style={{ marginTop: '6px', height: '42px' }} />
                  </div>
                </div>
              </fieldset>

              {/* Donation History & 90-Day Medical Certificate Rule */}
              <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', marginBottom: '16px', background: '#f8fafc' }}>
                <legend style={{ fontWeight: 'bold', color: '#0f172a', padding: '0 8px', fontSize: '14px' }}>
                  Donation History & Medical Eligibility
                </legend>

                <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                  <button
                    type="button"
                    disabled={Boolean(returningDonor)}
                    onClick={() => {
                      setDonatedPreviously(false);
                      setLastDonationDate('');
                      setMedicalCertificate('');
                      setMedicalCertificateName('');
                    }}
                    style={{
                      flex: 1, padding: '10px', borderRadius: '8px', fontWeight: 700, fontSize: '13px', cursor: 'pointer',
                      border: !donatedPreviously ? '2px solid #16a34a' : '1px solid #cbd5e1',
                      background: !donatedPreviously ? '#dcfce7' : '#fff',
                      color: !donatedPreviously ? '#15803d' : '#475569'
                    }}
                  >
                    First-Time Donor (Never Donated)
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(returningDonor)}
                    onClick={() => setDonatedPreviously(true)}
                    style={{
                      flex: 1, padding: '10px', borderRadius: '8px', fontWeight: 700, fontSize: '13px', cursor: 'pointer',
                      border: donatedPreviously ? '2px solid #e56254' : '1px solid #cbd5e1',
                      background: donatedPreviously ? '#fef2f2' : '#fff',
                      color: donatedPreviously ? '#e56254' : '#475569'
                    }}
                  >
                    I Have Donated Previously
                  </button>
                </div>

                {donatedPreviously && (
                  <div style={{ marginTop: '14px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Last Blood Donation Date *
                      <input
                        type="date"
                        disabled={Boolean(returningDonor)}
                        max={todayMaxDate}
                        value={lastDonationDate}
                        onChange={(e) => setLastDonationDate(e.target.value)}
                        style={{ marginTop: '6px', height: '42px' }}
                      />
                    </label>

                    {daysSinceDonation !== null && daysSinceDonation >= 90 && (
                      <div style={{ marginTop: '10px', background: '#dcfce7', border: '1px solid #bbf7d0', color: '#15803d', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 600 }}>
                        <Check size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
                        Eligible! It has been {daysSinceDonation} days since your last donation (90+ day cooldown completed). No certificate needed.
                      </div>
                    )}

                    {requiresMedicalCert && (
                      <div style={{ marginTop: '12px', background: '#fffbeb', border: '1px solid #fde68a', padding: '14px', borderRadius: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#b45309', fontWeight: 700, fontSize: '13px', marginBottom: '6px' }}>
                          <ShieldAlert size={16} /> Medical Clearance Certificate Required
                        </div>
                        <p style={{ margin: '0 0 10px', fontSize: '12px', color: '#92400e', lineHeight: 1.5 }}>
                          You donated <strong>{daysSinceDonation} days ago</strong> (within the standard 90-day recovery window). Please upload a valid Doctor / Blood Bank Medical Fitness Certificate for Admin verification.
                        </p>

                        <label
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '9px 14px',
                            background: '#fff', border: '1px dashed #d97706', borderRadius: '8px',
                            cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#b45309'
                          }}
                        >
                          <Upload size={15} />
                          {medicalCertificateName ? 'Replace Certificate' : 'Upload Medical Certificate (PDF / Image)'}
                          <input
                            type="file"
                            disabled={Boolean(returningDonor)}
                            accept="image/*,.pdf"
                            onChange={handleCertificateUpload}
                            style={{ display: 'none' }}
                          />
                        </label>

                        {medicalCertificateName && (
                          <div style={{ marginTop: '8px', fontSize: '12px', color: '#15803d', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <FileCheck2 size={15} /> Attached: {medicalCertificateName}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginTop: '14px', cursor: 'pointer', fontSize: '13px', color: '#334155', lineHeight: 1.5 }}>
                  <input
                    type="checkbox"
                    disabled={Boolean(returningDonor)}
                    checked={healthDeclared}
                    onChange={(e) => setHealthDeclared(e.target.checked)}
                    style={{ width: '16px', height: '16px', marginTop: '2px', accentColor: '#e56254' }}
                  />
                  <span>
                    I confirm that I weigh at least <strong>50 kg</strong>, have no recent fever, infection, major surgery, or tattoo/piercing in the last 6 months, and consent to admin verification.
                  </span>
                </label>
              </fieldset>

              {error && (
                <p style={{ color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', padding: '10px 14px', borderRadius: '6px', fontSize: '14px', marginBottom: '14px' }}>
                  {error}
                </p>
              )}

              <button
                className="primary-button"
                type="submit"
                disabled={isSubmitting || Boolean(returningDonor)}
                style={{ opacity: returningDonor ? 0.6 : 1, cursor: returningDonor ? 'not-allowed' : 'pointer' }}
              >
                {returningDonor
                  ? 'Already Registered on PulseLink'
                  : isSubmitting
                  ? 'Sending OTP...'
                  : 'Verify Email & Register as Donor'}{' '}
                {!returningDonor && <Check size={17} />}
              </button>
            </form>
          )}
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
              <h3 style={{ margin: '0 0 6px', color: '#0f172a' }}>Verify Donor Email</h3>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
                Enter the 6-digit OTP sent to <strong>{pendingPayload?.email}</strong>.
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
              onClick={handleVerifyAndRegister}
              disabled={isVerifyingOtp}
              style={{ width: '100%', padding: '12px', background: '#e56254', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer', opacity: isVerifyingOtp ? 0.7 : 1 }}
            >
              {isVerifyingOtp ? 'Verifying & Saving...' : 'Complete Donor Registration'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '14px' }}>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResendingOtp || isVerifyingOtp}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#475569',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <RotateCcw size={13} />
                {isResendingOtp ? 'Sending new OTP...' : 'Resend OTP code'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}