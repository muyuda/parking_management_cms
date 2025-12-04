
import React, { useState, useMemo, useEffect } from 'react';
import type { ParkingActivity } from '../types';
import { mockParkingActivity } from '../data/analyticsMockData';
import { mockFeeSetups } from '../data/mockData';
import DataTable, { SortConfig, ColumnDef } from '../components/DataTable';
import ManagementPage from '../components/ManagementPage';
import { ViewIcon, EditIcon, CheckOutIcon, FuturisticCircleBgLightIcon } from '../components/icons/Icons';
import EntityDetailView from '../components/EntityDetailView';

// Helper to format date for input/display
const formatDateTime = (date: Date): string => {
    return date.toISOString().replace('T', ' ').substring(0, 16);
};

// Helper for safe parsing
const parseDate = (dateStr: string | null | undefined): Date => {
    if (!dateStr) return new Date();
    // Handle T format or space format
    const cleanStr = dateStr.replace(' ', 'T');
    const date = new Date(cleanStr);
    return isNaN(date.getTime()) ? new Date() : date;
};

const ParkingCheckoutModal = ({ item, onConfirm, onCancel }: { item: ParkingActivity, onConfirm: (id: string, fee: number, paidAmount: number) => void, onCancel: () => void }) => {
    const [fee, setFee] = useState(0);
    const [paidAmount, setPaidAmount] = useState(0);
    const [checkOutTime] = useState(new Date());

    useEffect(() => {
        // Find fee config
        const feeConfig = mockFeeSetups.find(f => 
            f.parkingType === item.parkingType && f.vehicleType === item.vehicleType
        );

        if ((item.parkingType === 'Regular' || item.parkingType === 'Valet') && feeConfig) {
            const start = parseDate(item.checkIn);
            const end = checkOutTime;
            const diffMs = end.getTime() - start.getTime();
            const diffHours = diffMs / (1000 * 60 * 60);
            
            // Basic calculation logic similar to LiveConsole
            const calculatedFee = Math.ceil(Math.max(0, diffHours)) * feeConfig.feePerHour;
            setFee(calculatedFee);
            setPaidAmount(calculatedFee);
        } else {
            setFee(0);
            setPaidAmount(0);
        }
    }, [item, checkOutTime]);

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-down border border-medium">
                <div className="p-6">
                    <h3 className="text-2xl font-bold text-primary mb-2">Check Out Vehicle</h3>
                    <p className="text-light text-sm mb-6">Confirm details to complete parking session.</p>
                    
                    <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-medium mb-6">
                        <div className="flex justify-between">
                            <span className="text-sm font-medium text-light">Record ID:</span>
                            <span className="text-sm font-bold text-primary">{item.id}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-sm font-medium text-light">Vehicle:</span>
                            <span className="text-sm font-bold text-primary">{item.vehicleType}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-sm font-medium text-light">Check In:</span>
                            <span className="text-sm font-bold text-primary">{item.checkIn}</span>
                        </div>
                         <div className="flex justify-between">
                            <span className="text-sm font-medium text-light">Check Out:</span>
                            <span className="text-sm font-bold text-primary">{formatDateTime(checkOutTime)}</span>
                        </div>
                    </div>

                    <div className="mb-6">
                        <label className="block text-primary text-sm font-bold mb-2">Total Fee</label>
                        <div className="text-3xl font-bold text-primary">Rp {fee.toLocaleString()}</div>
                    </div>
                    
                     <div className="mb-6">
                        <label className="block text-primary text-sm font-bold mb-2">Amount Paid (Rp)</label>
                        <input 
                            type="number" 
                            value={paidAmount} 
                            onChange={(e) => setPaidAmount(parseInt(e.target.value) || 0)}
                            className="w-full px-4 py-3 text-primary bg-input-bg border border-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                        />
                    </div>

                    <div className="flex space-x-3">
                        <button onClick={onCancel} className="flex-1 py-2 px-4 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                        <button onClick={() => onConfirm(item.id, fee, paidAmount)} className="flex-1 py-2 px-4 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-colors shadow-lg shadow-green-200">Confirm</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ParkingEditForm = ({ item, onSave, onCancel, isAddingNew }: { item: ParkingActivity, onSave: (item: ParkingActivity) => void, onCancel: () => void, isAddingNew: boolean }) => {
    const [formState, setFormState] = useState(item);

    useEffect(() => {
        if (!isAddingNew && formState.checkIn && formState.checkOut && (formState.parkingType === 'Regular' || formState.parkingType === 'Valet')) {
            const feeConfig = mockFeeSetups.find(f => f.parkingType === formState.parkingType && f.vehicleType === formState.vehicleType);
            const feePerHour = feeConfig ? feeConfig.feePerHour : 5000;

            const start = parseDate(formState.checkIn);
            const end = parseDate(formState.checkOut);

            if (end > start) {
                const diffMs = end.getTime() - start.getTime();
                const diffHours = diffMs / (1000 * 60 * 60);
                const newFee = Math.ceil(diffHours) * feePerHour;
                
                setFormState(prev => ({ ...prev, fee: newFee, paidAmount: newFee }));
            } else {
                setFormState(prev => ({ ...prev, fee: 0, paidAmount: 0 }));
            }
        }
    }, [formState.checkIn, formState.checkOut, formState.parkingType, formState.vehicleType, isAddingNew]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        
        let finalValue: string | number = value;
        if (type === 'datetime-local' && value) {
            finalValue = value.replace('T', ' ');
        }
        if (type === 'number') {
            finalValue = parseInt(value, 10) || 0;
        }

        setFormState(prev => ({ ...prev, [name]: finalValue }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formState);
    };
    
    const formatForInput = (dateStr: string | null) => dateStr ? dateStr.replace(' ', 'T') : '';

    const inputClasses = "w-full px-4 py-3 text-primary bg-input-bg border border-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-all duration-300";
    const labelClasses = "block text-primary text-sm font-bold mb-2";
    const sectionTitleClasses = "text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-accent-hover to-accent pb-2 border-b-2 border-medium/80";

    return (
        <div className="relative bg-white p-8 rounded-3xl shadow-2xl border border-medium overflow-hidden animate-fade-in">
            <FuturisticCircleBgLightIcon className="absolute top-0 left-0 w-full h-full opacity-20 z-0" />
            <div className="relative z-10">
                <h3 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-accent to-primary mb-8">
                    {isAddingNew ? 'Create New Parking Record' : `Editing Parking Record: ${item.id}`}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div>
                            <label className={labelClasses}>Record ID</label>
                            <input type="text" name="id" value={formState.id} onChange={handleChange} className={`${inputClasses} ${!isAddingNew ? 'bg-slate-100 cursor-not-allowed' : ''}`} readOnly={!isAddingNew} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Parking Type</label>
                            <select name="parkingType" value={formState.parkingType} onChange={handleChange} className={inputClasses}>
                               <option value="Regular">Regular</option>
                               <option value="Member">Member</option>
                               <option value="Valet">Valet</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Vehicle Type</label>
                            <select name="vehicleType" value={formState.vehicleType} onChange={handleChange} className={inputClasses}>
                               <option value="Car">Car</option>
                               <option value="Motorcycle">Motorcycle</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Entry Type</label>
                            <select name="entryType" value={formState.entryType} onChange={handleChange} className={inputClasses}>
                               <option value="Print Ticket">Print Ticket</option>
                               <option value="EMoney">EMoney</option>
                               <option value="Members Card">Members Card</option>
                               <option value="Manual">Manual</option>
                            </select>
                        </div>
                         {formState.entryType === 'Members Card' && (
                            <div>
                               <label className={labelClasses}>Member's Card ID</label>
                               <input type="text" name="membersCardId" value={formState.membersCardId ?? ''} onChange={handleChange} className={inputClasses} />
                           </div>
                         )}
                        <div>
                            <label className={labelClasses}>Check-in</label>
                            <input type="datetime-local" name="checkIn" value={formatForInput(formState.checkIn)} onChange={handleChange} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Check-out</label>
                            <input type="datetime-local" name="checkOut" value={formatForInput(formState.checkOut)} onChange={handleChange} className={inputClasses} />
                        </div>
                        <div>
                            <label className={labelClasses}>Status</label>
                            <select name="status" value={formState.status} onChange={handleChange} className={inputClasses}>
                               <option value="Parked">Parked</option>
                               <option value="Completed">Completed</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Payment Type</label>
                            <select name="paymentType" value={formState.paymentType} onChange={handleChange} className={inputClasses}>
                               <option value="Cash">Cash</option>
                               <option value="Emoney">Emoney</option>
                               <option value="Members Card">Members Card</option>
                               <option value="Special Condition">Special Condition</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Fee (Rp)</label>
                            <input type="number" name="fee" value={formState.fee} onChange={handleChange} className={`${inputClasses} ${!isAddingNew ? 'bg-slate-100 cursor-not-allowed' : ''}`} readOnly={!isAddingNew} />
                        </div>
                        <div>
                            <label className={labelClasses}>Paid Amount (Rp)</label>
                            <input type="number" name="paidAmount" value={formState.paidAmount} onChange={handleChange} className={inputClasses} />
                        </div>
                    </div>
                    
                    <div className="pt-4 mt-6">
                        <h4 className={sectionTitleClasses}>CCTV Snapshot</h4>
                        <div className="mt-4">
                            <label className={labelClasses}>Image URL</label>
                            <input
                                type="text"
                                name="plateImageUrl"
                                value={formState.plateImageUrl ?? ''}
                                onChange={handleChange}
                                className={inputClasses}
                                placeholder="https://..."
                            />
                        </div>
                        {formState.plateImageUrl && (
                            <div className="mt-4 flex justify-center items-center bg-slate-50 rounded-2xl p-4 border border-medium">
                                <img
                                    src={formState.plateImageUrl}
                                    alt="CCTV snapshot preview"
                                    className="max-w-sm h-auto rounded-lg shadow-lg"
                                    style={{ aspectRatio: '16/9', objectFit: 'cover' }}
                                />
                            </div>
                        )}
                    </div>

                    <div className="pt-4">
                       <label className={labelClasses} htmlFor="remarks">Remarks (Mandatory)</label>
                       <textarea id="remarks" name="remarks" value={formState.remarks ?? ''} onChange={handleChange} required className={`${inputClasses} h-28`} />
                    </div>

                    <div className="flex justify-end space-x-4 pt-6">
                        <button type="button" onClick={onCancel} className="bg-slate-100 border border-slate-300 text-slate-700 font-bold py-2 px-6 rounded-lg hover:bg-slate-200 hover:border-slate-400 transition-all duration-200">Cancel</button>
                        <button type="submit" className="bg-gradient-to-r from-accent to-primary text-white font-bold py-2 px-6 rounded-lg hover:from-accent-hover hover:to-accent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-all duration-200 shadow-lg hover:shadow-indigo-300/50">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ParkingManagement: React.FC = () => {
    const [data, setData] = useState<ParkingActivity[]>(mockParkingActivity);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<SortConfig<ParkingActivity>>(null);
    const [viewItem, setViewItem] = useState<ParkingActivity | null>(null);
    const [editingItem, setEditingItem] = useState<ParkingActivity | null>(null);
    const [checkoutItem, setCheckoutItem] = useState<ParkingActivity | null>(null);
    const [isAddingNew, setIsAddingNew] = useState(false);

    const filteredData = useMemo(() => {
        let filtered = data.filter((item) =>
            Object.values(item).some((val) =>
                String(val).toLowerCase().includes(searchTerm.toLowerCase())
            )
        );

        if (sortConfig !== null) {
            filtered.sort((a, b) => {
                const valA = a[sortConfig.key] ?? '';
                const valB = b[sortConfig.key] ?? '';
                if (valA < valB) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (valA > valB) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return filtered;
    }, [data, searchTerm, sortConfig]);

    const handleExportCSV = () => {
        if (!filteredData.length) {
            alert('No data to export.');
            return;
        }
    
        const exportColumns: { key: keyof ParkingActivity; title: string }[] = [
            { key: 'id', title: 'Record ID' },
            { key: 'parkingType', title: 'Parking Type' },
            { key: 'vehicleType', title: 'Vehicle Type' },
            { key: 'entryType', title: 'Entry Type' },
            { key: 'checkIn', title: 'Check-in' },
            { key: 'checkOut', title: 'Check-out' },
            { key: 'duration', title: 'Duration' },
            { key: 'fee', title: 'Fee' },
            { key: 'status', title: 'Status' },
            { key: 'memberId', title: 'Member ID' },
            { key: 'membersCardId', title: "Member's Card ID" },
            { key: 'paymentType', title: 'Payment Type' },
            { key: 'paidAmount', title: 'Paid Amount' },
            { key: 'remarks', title: 'Remarks' },
        ];
    
        const headers = exportColumns.map(c => c.title).join(',');
    
        const rows = filteredData.map(row => {
            return exportColumns.map(col => {
                let val = row[col.key] ?? '';
                let strVal = String(val);
                // Escape commas and quotes for CSV format
                if (strVal.includes(',') || strVal.includes('"') || strVal.includes('\n')) {
                    strVal = `"${strVal.replace(/"/g, '""')}"`;
                }
                return strVal;
            }).join(',');
        }).join('\n');
    
        const csvContent = `${headers}\n${rows}`;
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', 'parking_activity_export.csv');
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const columns: ColumnDef<ParkingActivity>[] = [
        { accessorKey: 'id', header: 'Record ID', cell: (info) => info.id },
        { accessorKey: 'parkingType', header: 'Parking Type', cell: (info) => info.parkingType },
        { accessorKey: 'vehicleType', header: 'Vehicle', cell: (info) => info.vehicleType },
        { accessorKey: 'entryType', header: 'Entry Type', cell: (info) => info.entryType },
        { accessorKey: 'checkIn', header: 'Check-in', cell: (info) => info.checkIn },
        { accessorKey: 'status', header: 'Status', cell: (info) => (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                info.status === 'Parked' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
            }`}>{info.status}</span>
        )},
        { accessorKey: 'paidAmount', header: 'Paid Amount', cell: (info) => `Rp ${info.paidAmount.toLocaleString()}` },
    ];

    const handleView = (item: ParkingActivity) => {
      setEditingItem(null);
      setCheckoutItem(null);
      setIsAddingNew(false);
      setViewItem(item);
    };
    const handleEdit = (item: ParkingActivity) => {
      setViewItem(null);
      setCheckoutItem(null);
      setIsAddingNew(false);
      setEditingItem(item);
    };
    const handleCheckOutClick = (item: ParkingActivity) => {
        setCheckoutItem(item);
    };
    const handleConfirmCheckOut = (id: string, fee: number, paidAmount: number) => {
        const checkoutTime = formatDateTime(new Date());
        setData(prev => prev.map(item => {
            if (item.id === id) {
                // Calculate duration
                const start = parseDate(item.checkIn);
                const end = new Date();
                const diffMs = end.getTime() - start.getTime();
                const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                
                return {
                    ...item,
                    status: 'Completed',
                    checkOut: checkoutTime,
                    duration: `${diffHours}h`,
                    fee: fee,
                    paidAmount: paidAmount,
                }
            }
            return item;
        }));
        setCheckoutItem(null);
    };

    const handleUpdate = (updatedItem: ParkingActivity) => {
        if (!updatedItem.remarks?.trim()) {
            alert('Remarks are mandatory.');
            return;
        }
        
        if (isAddingNew) {
            setData(d => [updatedItem, ...d]);
        } else {
            setData(d => d.map(i => i.id === updatedItem.id ? updatedItem : i));
        }
        setEditingItem(null);
        setIsAddingNew(false);
    };

    const handleCancelEdit = () => {
        setEditingItem(null);
        setIsAddingNew(false);
    }
    
    const handleAddNew = () => {
        setIsAddingNew(true);
        setViewItem(null);
        setCheckoutItem(null);
        
        const newId = `PA-MAN-${Date.now().toString().slice(-4)}`;
        const now = formatDateTime(new Date());
        
        setEditingItem({
            id: newId,
            parkingType: 'Regular',
            vehicleType: 'Car',
            entryType: 'Manual',
            checkIn: now,
            checkOut: null,
            duration: '...',
            fee: 0,
            status: 'Parked',
            paymentType: 'Cash',
            paidAmount: 0,
            remarks: 'Manual entry',
            plateImageUrl: ''
        });
    };

    const renderDetailView = () => {
        if (!viewItem) return null;

        const DetailField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
            <div className="bg-slate-50 border border-medium rounded-xl p-4">
                <p className="block text-primary text-sm font-bold mb-1">{label}</p>
                <div className="mt-1">{children}</div>
            </div>
        );
        
        const TextValue: React.FC<{children: React.ReactNode}> = ({ children }) => (
            <p className="text-lg font-semibold text-primary break-words">{children}</p>
        );
    
        const DetailSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
            <div className="space-y-4">
                <h4 className="text-2xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-accent-hover to-accent pb-2 border-b-2 border-medium">{title}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {children}
                </div>
            </div>
        );
    
        return (
            <div className="animate-fade-in relative bg-white text-primary p-8 rounded-3xl overflow-hidden shadow-2xl border border-medium">
                 <FuturisticCircleBgLightIcon className="absolute top-0 left-0 w-full h-full opacity-20 z-0" />
                 <div className="relative z-10 space-y-8">
                    <div className="flex justify-between items-center">
                        <h3 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-accent to-primary">Parking Activity Details</h3>
                        <button
                            onClick={() => setViewItem(null)}
                            className="bg-slate-100 border border-slate-300 text-slate-700 font-bold py-2 px-6 rounded-lg hover:bg-slate-200 hover:border-slate-400 transition-all duration-200"
                        >
                            &larr; Back to List
                        </button>
                    </div>
                    
                    <DetailSection title="Session Details">
                        <DetailField label="Record ID"><TextValue>{viewItem.id}</TextValue></DetailField>
                        <DetailField label="Status">
                             <span className={`px-3 py-1.5 text-sm font-bold rounded-full inline-block ${
                                viewItem.status === 'Parked' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                            }`}>{viewItem.status}</span>
                        </DetailField>
                        <DetailField label="Check-in Time"><TextValue>{viewItem.checkIn}</TextValue></DetailField>
                        <DetailField label="Check-out Time"><TextValue>{viewItem.checkOut || 'Not Checked Out'}</TextValue></DetailField>
                        <DetailField label="Duration"><TextValue>{viewItem.duration}</TextValue></DetailField>
                    </DetailSection>
        
                    <DetailSection title="Parking & Entry Information">
                        <DetailField label="Parking Type"><TextValue>{viewItem.parkingType}</TextValue></DetailField>
                        <DetailField label="Vehicle Type"><TextValue>{viewItem.vehicleType}</TextValue></DetailField>
                        <DetailField label="Entry Type"><TextValue>{viewItem.entryType}</TextValue></DetailField>
                        {viewItem.memberId && <DetailField label="Member ID"><TextValue>{viewItem.memberId}</TextValue></DetailField>}
                        {viewItem.membersCardId && <DetailField label="Member Card ID"><TextValue>{viewItem.membersCardId}</TextValue></DetailField>}
                        {viewItem.entryType === 'Print Ticket' && (
                            <DetailField label="Parking Ticket">
                                <a href="#" onClick={(e) => e.preventDefault()} className="text-accent hover:text-accent-hover text-lg font-semibold transition-colors">View Ticket PDF</a>
                            </DetailField>
                        )}
                    </DetailSection>
        
                    <DetailSection title="Payment Details">
                        <DetailField label="Payment Type"><TextValue>{viewItem.paymentType}</TextValue></DetailField>
                        <DetailField label="Fee"><TextValue>Rp {viewItem.fee.toLocaleString()}</TextValue></DetailField>
                        <DetailField label="Paid Amount"><TextValue>Rp {viewItem.paidAmount.toLocaleString()}</TextValue></DetailField>
                    </DetailSection>
        
                    {viewItem.remarks && viewItem.remarks.trim() && (
                        <div className="space-y-4">
                             <h4 className="text-2xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-accent-hover to-accent pb-2 border-b-2 border-medium">Remarks</h4>
                            <p className="whitespace-pre-wrap bg-slate-50 border border-medium p-4 rounded-xl text-primary">{viewItem.remarks}</p>
                        </div>
                    )}
                    
                    {viewItem.plateImageUrl && (
                        <div className="space-y-4">
                           <h4 className="text-2xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-accent-hover to-accent pb-2 border-b-2 border-medium">CCTV Snapshot</h4>
                           <div className="flex justify-center items-center bg-slate-50 rounded-2xl p-4 border border-medium">
                                <img
                                    src={viewItem.plateImageUrl}
                                    alt={`CCTV Snapshot for Parking ID ${viewItem.id}`}
                                    className="max-w-md h-auto rounded-lg shadow-lg"
                                    style={{ aspectRatio: '16/9', objectFit: 'cover' }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderActions = (item: ParkingActivity) => (
        <div className="flex items-center justify-end space-x-2">
            {item.status === 'Parked' && (
                <button 
                    onClick={() => handleCheckOutClick(item)} 
                    className="flex items-center px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors shadow-sm text-xs font-bold mr-2" 
                    title="Check Out"
                >
                    <CheckOutIcon className="w-4 h-4 mr-1"/>
                    Check Out
                </button>
            )}
            <button onClick={() => handleView(item)} className="p-2 text-sky-500 hover:text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors"><ViewIcon className="w-5 h-5"/></button>
            <button onClick={() => handleEdit(item)} className="p-2 text-amber-500 hover:text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"><EditIcon className="w-5 h-5"/></button>
        </div>
    );

    const renderTable = () => (
      <DataTable
        data={filteredData}
        columns={columns}
        sortConfig={sortConfig}
        setSortConfig={setSortConfig}
        renderActions={renderActions}
      />
    );
    
    const mainContent = viewItem ? renderDetailView() : editingItem ? <ParkingEditForm item={editingItem} onSave={handleUpdate} onCancel={handleCancelEdit} isAddingNew={isAddingNew} /> : null;

    return (
        <>
            <ManagementPage
                title="Parking Activity"
                data={filteredData}
                columns={columns}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onExport={handleExportCSV}
                onAddNew={handleAddNew}
                renderTable={renderTable}
            >
                {mainContent}
            </ManagementPage>
            {checkoutItem && (
                <ParkingCheckoutModal 
                    item={checkoutItem} 
                    onConfirm={handleConfirmCheckOut} 
                    onCancel={() => setCheckoutItem(null)} 
                />
            )}
        </>
    );
};

export default ParkingManagement;
