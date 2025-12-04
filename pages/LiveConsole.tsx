
import React, { useState, useEffect, useMemo } from 'react';
import type { ParkingActivity } from '../types';
import { mockParkingActivity } from '../data/analyticsMockData';
import { mockFeeSetups } from '../data/mockData';
import { ArrowUpCircleIcon, ArrowDownCircleIcon, EditIcon, FuturisticCircleBgLightIcon, CarIcon } from '../components/icons/Icons';

const formatDateTime = (date: Date): string => {
    return date.toISOString().replace('T', ' ').substring(0, 16);
};

const parseDate = (dateStr: string | null | undefined): Date => {
    if (!dateStr) return new Date();
    // Handle T format or space format
    const cleanStr = dateStr.replace(' ', 'T');
    const date = new Date(cleanStr);
    return isNaN(date.getTime()) ? new Date() : date;
};

// --- Helper Components ---

const CurrentTimeClock: React.FC = () => {
    const [time, setTime] = useState(new Date());
    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);
    return <span className="font-mono text-xl text-primary font-bold tracking-widest">{time.toLocaleTimeString()}</span>;
};

const Card: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={`relative bg-white/90 backdrop-blur-md border border-medium rounded-3xl shadow-xl overflow-hidden ${className}`}>
        {children}
    </div>
);

const StatDisplay: React.FC<{ label: string; value: string | number; colorClass?: string }> = ({ label, value, colorClass = "text-primary" }) => (
    <div className="flex flex-col items-center p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm transition-transform hover:scale-105 duration-200">
        <p className="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-1">{label}</p>
        <p className={`text-4xl font-extrabold ${colorClass}`}>{value}</p>
    </div>
);

// --- Main Component ---

const LiveConsole: React.FC = () => {
    // --- State ---
    const [liveParkingData, setLiveParkingData] = useState<ParkingActivity[]>(mockParkingActivity);
    const [totalCapacity, setTotalCapacity] = useState(300);
    const [isEditingCapacity, setIsEditingCapacity] = useState(false);
    const [tempCapacity, setTempCapacity] = useState(String(totalCapacity));

    // Action Console State
    const [activeTab, setActiveTab] = useState<'checkin' | 'checkout'>('checkin');
    
    // Check-in Form
    const [checkInType, setCheckInType] = useState<'Regular' | 'Member' | 'Valet'>('Regular');
    const [vehicleType, setVehicleType] = useState<'Car' | 'Motorcycle'>('Car');
    const [memberCardId, setMemberCardId] = useState('');

    // Check-out Form
    const [checkOutId, setCheckOutId] = useState('');
    const [checkOutRecord, setCheckOutRecord] = useState<ParkingActivity | null>(null);
    const [checkOutFee, setCheckOutFee] = useState(0);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // Enforce Valet -> Car only rule
    useEffect(() => {
        if (checkInType === 'Valet') {
            setVehicleType('Car');
        }
    }, [checkInType]);

    // --- Derived Data ---
    const currentlyParked = useMemo(() => liveParkingData.filter(p => p.status === 'Parked'), [liveParkingData]);
    const occupiedCount = currentlyParked.length;
    const availableCount = totalCapacity - occupiedCount;
    const occupancyRate = totalCapacity > 0 ? Math.round((occupiedCount / totalCapacity) * 100) : 100;

    const recentActivity = useMemo(() => {
        return [...liveParkingData]
            .sort((a, b) => {
                const timeA = parseDate(a.checkOut || a.checkIn).getTime();
                const timeB = parseDate(b.checkOut || b.checkIn).getTime();
                return timeB - timeA;
            })
            .slice(0, 10);
    }, [liveParkingData]);

    // Check-out Suggestion Logic
    const filteredSuggestions = useMemo(() => {
        if (!checkOutId) return currentlyParked;
        const lowerInput = checkOutId.toLowerCase();
        return currentlyParked.filter(p => 
            p.id.toLowerCase().includes(lowerInput) || 
            p.vehicleType.toLowerCase().includes(lowerInput) ||
            p.parkingType.toLowerCase().includes(lowerInput)
        );
    }, [checkOutId, currentlyParked]);

    // Fee Calculation Effect
    useEffect(() => {
        if (checkOutId) {
            const record = currentlyParked.find(p => p.id.toLowerCase() === checkOutId.toLowerCase());
            if (record) {
                setCheckOutRecord(record);
                const feeConfig = mockFeeSetups.find(f => 
                    f.parkingType === record.parkingType && f.vehicleType === record.vehicleType
                );

                if ((record.parkingType === 'Regular' || record.parkingType === 'Valet') && feeConfig) {
                    const start = parseDate(record.checkIn);
                    const end = new Date();
                    const diffMs = end.getTime() - start.getTime();
                    const diffHours = diffMs / (1000 * 60 * 60);
                    const calculatedFee = Math.ceil(Math.max(0, diffHours)) * feeConfig.feePerHour;
                    setCheckOutFee(calculatedFee);
                } else {
                    setCheckOutFee(0);
                }
            } else {
                setCheckOutRecord(null);
                setCheckOutFee(0);
            }
        } else {
            setCheckOutRecord(null);
            setCheckOutFee(0);
        }
    }, [checkOutId, currentlyParked]);


    // --- Handlers ---

    const handleCheckIn = () => {
        const entryTypeMap: Record<string, 'Print Ticket' | 'Members Card' | 'Manual'> = {
            'Regular': 'Print Ticket',
            'Member': 'Members Card',
            'Valet': 'Manual'
        };

        const newEntry: ParkingActivity = {
            id: `PA-${Date.now().toString().slice(-6)}`,
            parkingType: checkInType,
            vehicleType: vehicleType,
            entryType: entryTypeMap[checkInType] || 'Print Ticket',
            checkIn: formatDateTime(new Date()),
            checkOut: null,
            duration: '...',
            fee: 0,
            status: 'Parked',
            paymentType: checkInType === 'Member' ? 'Members Card' : 'Cash',
            paidAmount: 0,
            membersCardId: checkInType === 'Member' ? memberCardId : undefined,
            remarks: 'Manual Check-in via Console',
            plateImageUrl: 'https://placehold.co/600x400/e2e8f0/475569/png?text=Entry+Cam'
        };
        setLiveParkingData(prev => [newEntry, ...prev]);
        setMemberCardId('');
        alert(`Checked In: ${newEntry.id}`);
    };

    const handleCheckOut = () => {
        if (!checkOutRecord) {
            alert('Invalid Record selected.');
            return;
        }
        setLiveParkingData(prev => prev.map(p =>
            p.id === checkOutRecord.id
                ? { 
                    ...p, 
                    status: 'Completed', 
                    checkOut: formatDateTime(new Date()), 
                    paidAmount: checkOutFee, 
                    fee: checkOutFee,
                    remarks: 'Manual Check-out via Console' 
                  }
                : p
        ));
        setCheckOutId('');
        setCheckOutRecord(null);
        setCheckOutFee(0);
        alert(`Checked Out: ${checkOutRecord.id}. Fee: Rp ${checkOutFee.toLocaleString()}`);
    };

    const handleCapacityUpdate = () => {
        const val = parseInt(tempCapacity, 10);
        if (!isNaN(val) && val >= occupiedCount) {
            setTotalCapacity(val);
            setIsEditingCapacity(false);
        } else {
            alert('Invalid capacity. Must be number >= occupied count.');
        }
    };

    const handleSelectSuggestion = (id: string) => {
        setCheckOutId(id);
        setIsDropdownOpen(false);
    };

    // --- Render ---

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full p-2">
            
            {/* LEFT COLUMN: Action Console (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
                <Card className="flex-1 flex flex-col p-6">
                    <FuturisticCircleBgLightIcon className="absolute top-0 left-0 w-full h-full opacity-30 z-0 pointer-events-none" />
                    <div className="relative z-10 flex flex-col h-full">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-primary">Action Console</h2>
                            <div className="bg-white/50 px-3 py-1 rounded-full border border-white">
                                <CurrentTimeClock />
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
                            <button
                                onClick={() => setActiveTab('checkin')}
                                className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all duration-200 ${
                                    activeTab === 'checkin' ? 'bg-white text-accent shadow-md transform scale-[1.02]' : 'text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Check-in
                            </button>
                            <button
                                onClick={() => setActiveTab('checkout')}
                                className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all duration-200 ${
                                    activeTab === 'checkout' ? 'bg-white text-accent shadow-md transform scale-[1.02]' : 'text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Check-out
                            </button>
                        </div>

                        {/* CHECK-IN FORM */}
                        {activeTab === 'checkin' && (
                            <div className="space-y-5 animate-fade-in-down">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Parking Type</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {['Regular', 'Member', 'Valet'].map((type) => (
                                            <button
                                                key={type}
                                                onClick={() => setCheckInType(type as any)}
                                                className={`py-2 px-1 rounded-lg text-sm font-medium border-2 transition-colors ${
                                                    checkInType === type 
                                                    ? 'border-accent bg-accent/10 text-accent' 
                                                    : 'border-transparent bg-slate-50 text-slate-600 hover:bg-slate-100'
                                                }`}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Vehicle Type</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {['Car', 'Motorcycle'].map((type) => {
                                            const isDisabled = checkInType === 'Valet' && type !== 'Car';
                                            return (
                                                <button
                                                    key={type}
                                                    disabled={isDisabled}
                                                    onClick={() => setVehicleType(type as any)}
                                                    className={`py-2 px-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                                                        vehicleType === type 
                                                        ? 'border-accent bg-accent/10 text-accent' 
                                                        : 'border-transparent bg-slate-50 text-slate-600 hover:bg-slate-100'
                                                    } ${isDisabled ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border-transparent hover:bg-slate-100' : ''}`}
                                                >
                                                    {type}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {checkInType === 'Member' && (
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Member Card ID</label>
                                        <input
                                            type="text"
                                            value={memberCardId}
                                            onChange={(e) => setMemberCardId(e.target.value)}
                                            className="w-full px-4 py-3 bg-white border border-medium rounded-xl focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-all"
                                            placeholder="Scan Card..."
                                            autoFocus
                                        />
                                    </div>
                                )}

                                <div className="pt-4 mt-auto">
                                    <button
                                        onClick={handleCheckIn}
                                        className="w-full py-4 bg-gradient-to-r from-accent to-primary text-white font-bold rounded-xl shadow-lg hover:shadow-indigo-500/30 transform hover:-translate-y-0.5 transition-all duration-200"
                                    >
                                        CONFIRM CHECK-IN
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* CHECK-OUT FORM */}
                        {activeTab === 'checkout' && (
                            <div className="space-y-5 flex flex-col h-full animate-fade-in-down">
                                <div className="relative">
                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Parking Record ID</label>
                                    <input
                                        type="text"
                                        value={checkOutId}
                                        onChange={(e) => {
                                            setCheckOutId(e.target.value);
                                            setIsDropdownOpen(true);
                                        }}
                                        onFocus={() => setIsDropdownOpen(true)}
                                        onBlur={() => {
                                            setTimeout(() => setIsDropdownOpen(false), 200);
                                        }}
                                        className="w-full px-4 py-3 bg-white border border-medium rounded-xl focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-all font-mono text-lg"
                                        placeholder="Enter Ticket ID..."
                                        autoComplete="off"
                                    />
                                    
                                    {/* ENHANCED DROPDOWN */}
                                    {isDropdownOpen && filteredSuggestions.length > 0 && (
                                        <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] border border-slate-100 overflow-hidden ring-1 ring-slate-200/50">
                                            <div className="max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                                                {filteredSuggestions.map((item) => (
                                                    <div
                                                        key={item.id}
                                                        onMouseDown={() => handleSelectSuggestion(item.id)}
                                                        className="group flex items-center justify-between p-4 hover:bg-gradient-to-r hover:from-indigo-50 hover:to-white cursor-pointer border-b border-slate-50 last:border-0 transition-all duration-200"
                                                    >
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${
                                                                item.vehicleType === 'Car' 
                                                                    ? 'bg-indigo-100 text-indigo-600' 
                                                                    : 'bg-teal-100 text-teal-600'
                                                            }`}>
                                                                {item.vehicleType === 'Car' ? <CarIcon className="w-5 h-5" /> : <span className="text-xs font-bold">Moto</span>}
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-bold text-slate-700 font-mono group-hover:text-indigo-700 transition-colors">{item.id}</span>
                                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase tracking-wider ${
                                                                        item.parkingType === 'Member' ? 'bg-purple-50 text-purple-700 border-purple-200' : 
                                                                        item.parkingType === 'Valet' ? 'bg-pink-50 text-pink-700 border-pink-200' : 
                                                                        'bg-blue-50 text-blue-700 border-blue-200'
                                                                    }`}>
                                                                        {item.parkingType}
                                                                    </span>
                                                                </div>
                                                                <div className="text-xs text-slate-400 mt-0.5">
                                                                    In: <span className="font-mono text-slate-600">{item.checkIn.split(' ')[1]}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex flex-col items-end opacity-60 group-hover:opacity-100 transition-opacity">
                                                            <div className="w-2 h-2 rounded-full bg-green-500 mb-1"></div>
                                                            <span className="text-[10px] text-green-600 font-bold uppercase">Parked</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="bg-slate-50 p-2 text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                                {filteredSuggestions.length} vehicle{filteredSuggestions.length !== 1 ? 's' : ''} found
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {checkOutRecord ? (
                                    <div className="bg-slate-50 rounded-xl p-4 border border-medium space-y-3">
                                        <div className="flex justify-between border-b border-slate-200 pb-2">
                                            <span className="text-slate-500 text-sm">Vehicle Type</span>
                                            <span className="font-bold text-primary">{checkOutRecord.vehicleType}</span>
                                        </div>
                                        <div className="flex justify-between border-b border-slate-200 pb-2">
                                            <span className="text-slate-500 text-sm">Check In</span>
                                            <span className="font-bold text-primary">{checkOutRecord.checkIn.split(' ')[1]}</span>
                                        </div>
                                        <div className="flex justify-between items-center pt-2">
                                            <span className="text-slate-500 text-sm font-bold">TOTAL FEE</span>
                                            <span className="text-2xl font-extrabold text-green-600">
                                                Rp {checkOutFee.toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                                        <p className="text-slate-400 text-sm">Scan ticket or enter ID to calculate fee</p>
                                    </div>
                                )}

                                <div className="mt-auto">
                                    <button
                                        onClick={handleCheckOut}
                                        disabled={!checkOutRecord}
                                        className={`w-full py-4 font-bold rounded-xl shadow-lg transition-all duration-200 ${
                                            checkOutRecord 
                                            ? 'bg-green-500 text-white hover:bg-green-600 hover:shadow-green-500/30 transform hover:-translate-y-0.5' 
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                        }`}
                                    >
                                        {checkOutRecord ? 'COMPLETE PAYMENT & EXIT' : 'WAITING FOR RECORD'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </Card>
            </div>

            {/* CENTER & RIGHT COLUMN: Statistics & Activity (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
                
                {/* Top Row: Capacity Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-6 md:col-span-2">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="text-lg font-bold text-primary">Live Capacity</h3>
                            {!isEditingCapacity ? (
                                <button onClick={() => { setTempCapacity(String(totalCapacity)); setIsEditingCapacity(true); }} className="text-accent hover:text-accent-hover transition-colors">
                                    <EditIcon className="w-5 h-5" />
                                </button>
                            ) : (
                                <div className="flex gap-2">
                                    <input 
                                        type="number" 
                                        className="w-20 px-2 py-1 text-sm border rounded" 
                                        value={tempCapacity} 
                                        onChange={(e) => setTempCapacity(e.target.value)} 
                                    />
                                    <button onClick={handleCapacityUpdate} className="text-xs bg-green-500 text-white px-2 rounded hover:bg-green-600">Save</button>
                                    <button onClick={() => setIsEditingCapacity(false)} className="text-xs bg-slate-300 text-slate-700 px-2 rounded hover:bg-slate-400">X</button>
                                </div>
                            )}
                        </div>
                        
                        <div className="flex items-center gap-6 mt-4">
                            {/* Circular Progress */}
                            <div className="relative w-32 h-32 flex items-center justify-center">
                                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 128 128">
                                    <circle cx="64" cy="64" r="50" stroke="#e2e8f0" strokeWidth="12" fill="none" />
                                    <circle 
                                        cx="64" cy="64" r="50" 
                                        stroke="#4A55A2" strokeWidth="12" fill="none" 
                                        strokeDasharray="314" 
                                        strokeDashoffset={314 - (314 * occupancyRate) / 100}
                                        strokeLinecap="round"
                                        className="transition-all duration-1000 ease-out"
                                    />
                                </svg>
                                <div className="absolute flex flex-col items-center">
                                    <span className="text-2xl font-bold text-primary">{occupancyRate}%</span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Occupied</span>
                                </div>
                            </div>
                            
                            <div className="flex-1 grid grid-cols-2 gap-4">
                                <StatDisplay label="Available" value={availableCount} colorClass="text-green-500" />
                                <StatDisplay label="Occupied" value={occupiedCount} colorClass="text-accent" />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-6 flex flex-col justify-center">
                        <h3 className="text-lg font-bold text-primary mb-4 text-center">Total Capacity</h3>
                        <div className="flex-1 flex items-center justify-center">
                            <span className="text-6xl font-black text-slate-200 tracking-tighter">{totalCapacity}</span>
                        </div>
                    </Card>
                </div>

                {/* Bottom Row: Recent Activity */}
                <Card className="flex-1 flex flex-col overflow-hidden p-0">
                    <div className="p-6 border-b border-medium bg-white/50">
                        <h3 className="text-lg font-bold text-primary">Recent Gate Activity</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-0">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
                                <tr>
                                    <th className="px-6 py-3 font-bold">Time</th>
                                    <th className="px-6 py-3 font-bold">Event</th>
                                    <th className="px-6 py-3 font-bold">ID</th>
                                    <th className="px-6 py-3 font-bold">Type</th>
                                    <th className="px-6 py-3 font-bold text-right">Fee</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentActivity.map((activity) => {
                                    const isEntry = activity.checkOut === null;
                                    const time = isEntry ? activity.checkIn : activity.checkOut;
                                    return (
                                        <tr key={activity.id} className="hover:bg-indigo-50/30 transition-colors">
                                            <td className="px-6 py-4 font-mono text-slate-600">
                                                {time?.split(' ')[1]}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                                                    isEntry 
                                                    ? 'bg-blue-100 text-blue-700' 
                                                    : 'bg-green-100 text-green-700'
                                                }`}>
                                                    {isEntry ? <ArrowDownCircleIcon className="w-3.5 h-3.5" /> : <ArrowUpCircleIcon className="w-3.5 h-3.5" />}
                                                    {isEntry ? 'Check-in' : 'Check-out'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 font-medium text-primary">{activity.id}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-slate-600">{activity.vehicleType}</span>
                                                    <span className={`text-[10px] px-1.5 rounded border ${
                                                        activity.parkingType === 'Member' ? 'border-indigo-200 text-indigo-600' : 'border-slate-200 text-slate-500'
                                                    }`}>
                                                        {activity.parkingType}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono font-medium">
                                                {isEntry ? '-' : `Rp ${activity.paidAmount.toLocaleString()}`}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default LiveConsole;
