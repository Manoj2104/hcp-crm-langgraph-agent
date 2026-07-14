import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDoctors, addDoctorToList } from '../redux/doctorSlice';
import api from '../services/api';
import { 
  Plus, 
  Search, 
  MapPin, 
  Phone, 
  Mail, 
  Stethoscope, 
  Eye, 
  Edit2, 
  Trash2, 
  Filter,
  CheckCircle,
  X
} from 'lucide-react';
import { useLocation } from 'react-router-dom';

const HCPModule = () => {
  const dispatch = useDispatch();
  const { list: doctors, loading } = useSelector((state) => state.doctors);

  const location = useLocation();
  const urlSearch = React.useMemo(() => {
    const queryParams = new URLSearchParams(location.search);
    return queryParams.get('search') || '';
  }, [location.search]);

  // States
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [specialtyFilter, setSpecialtyFilter] = useState('');

  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [editingDoctorId, setEditingDoctorId] = useState(null);
  const [isCustomSpecialty, setIsCustomSpecialty] = useState(false);
  const [customSpecialty, setCustomSpecialty] = useState('');
  
  // Add Doctor Form State
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    specialty: 'Cardiologist',
    hospital_name: 'Apollo Hospital',
    city: 'New York',
    state: 'NY',
    phone: '',
    email: '',
    products_interested: '',
    ai_notes: ''
  });

  useEffect(() => {
    dispatch(fetchDoctors());
  }, [dispatch]);

  const resetForm = () => {
    setNewDoctor({
      name: '',
      specialty: 'Cardiologist',
      hospital_name: 'Apollo Hospital',
      city: 'New York',
      state: 'NY',
      phone: '',
      email: '',
      products_interested: '',
      ai_notes: ''
    });
    setIsCustomSpecialty(false);
    setCustomSpecialty('');
    setEditingDoctorId(null);
    setModalMode('add');
  };

  const openAddModal = () => {
    resetForm();
    setModalMode('add');
    setIsModalOpen(true);
  };

  const handleEditDoctor = (doc) => {
    setModalMode('edit');
    setEditingDoctorId(doc.id);
    setNewDoctor({
      name: doc.name,
      specialty: doc.specialty,
      hospital_name: doc.hospital?.name || '',
      city: doc.city,
      state: doc.state,
      phone: doc.phone || '',
      email: doc.email || '',
      products_interested: doc.products_interested || '',
      ai_notes: doc.ai_notes || ''
    });
    
    const baseSpecialties = ['Cardiologist', 'Neurologist', 'Oncologist', 'Pediatrician', 'Endocrinologist'];
    if (!baseSpecialties.includes(doc.specialty)) {
      setIsCustomSpecialty(true);
      setCustomSpecialty(doc.specialty);
    } else {
      setIsCustomSpecialty(false);
      setCustomSpecialty('');
    }
    
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      const finalSpecialty = isCustomSpecialty ? customSpecialty.trim() : newDoctor.specialty;
      if (!finalSpecialty) {
        alert("Please enter a specialty");
        return;
      }

      const formatted = {
        ...newDoctor,
        specialty: finalSpecialty,
        products_interested: newDoctor.products_interested
      };

      if (modalMode === 'edit') {
        await api.put(`/api/doctors/${editingDoctorId}`, formatted);
        dispatch(fetchDoctors());
      } else {
        const res = await api.post('/api/doctors', formatted);
        dispatch(addDoctorToList(res.data));
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      console.error('Failed to save doctor:', err);
    }
  };

  const handleDeleteDoctor = async (id) => {
    if (!window.confirm('Are you sure you want to delete this doctor?')) return;
    try {
      await api.delete(`/api/doctors/${id}`);
      dispatch(fetchDoctors());
    } catch (err) {
      console.error('Failed to delete doctor:', err);
    }
  };

  const handleOpenDetail = (doc) => {
    setSelectedDoctor(doc);
    setIsDetailOpen(true);
  };

  // Filter and Sort Logic
  const filteredDoctors = doctors
    .filter((doc) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        doc.name.toLowerCase().includes(query) || 
        doc.city.toLowerCase().includes(query) ||
        doc.hospital?.name.toLowerCase().includes(query);
        
      const matchesSpecialty = 
        !specialtyFilter || doc.specialty.toLowerCase() === specialtyFilter.toLowerCase();
        
      return matchesSearch && matchesSpecialty;
    })
    .sort((a, b) => {
      let valA = a[sortBy] || '';
      let valB = b[sortBy] || '';
      
      if (sortBy === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      }
      
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  // Unique specialties for filter dropdown (dynamically includes any specialties in the database)
  const baseSpecialties = ['Cardiologist', 'Neurologist', 'Oncologist', 'Pediatrician', 'Endocrinologist'];
  const specialties = Array.from(new Set([
    ...baseSpecialties,
    ...doctors.map(d => d.specialty).filter(Boolean)
  ]));

  return (
    <div className="p-8 bg-[#faf9ff] dark:bg-slate-950 min-h-screen space-y-6 select-none">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-[22px] font-extrabold text-[#1a183d] dark:text-slate-100 tracking-tight">
            Healthcare Professionals Directory
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage doctor files, therapeutic fields, and history reports
          </p>
        </div>
        
        <button
          onClick={openAddModal}
          className="flex items-center space-x-2 px-5 py-2.5 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white text-xs font-bold rounded-[18px] shadow-md shadow-[#5e5adb]/10 transition active:translate-y-px"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>Add HCP</span>
        </button>
      </div>

      {/* Filter and Search Bar Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-[28px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-wrap gap-4 items-center">
        
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <input
            type="text"
            placeholder="Search by name, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl focus:ring-2 focus:ring-[#5e5adb] focus:bg-white dark:focus:bg-slate-950 transition outline-none text-slate-700 dark:text-slate-200"
          />
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
        </div>

        {/* Specialty Filter */}
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-600 dark:text-slate-200 min-w-[160px]"
        >
          <option value="">All Specialties</option>
          {specialties.map((spec) => (
            <option key={spec} value={spec}>{spec}</option>
          ))}
        </select>

        {/* Sort By */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-600 dark:text-slate-200 min-w-[160px]"
        >
          <option value="name">Sort by: Name</option>
          <option value="interaction_count">Sort by: Visits</option>
        </select>

        {/* Sort Order */}
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-600 dark:text-slate-200 min-w-[160px]"
        >
          <option value="asc">Order: Ascending</option>
          <option value="desc">Order: Descending</option>
        </select>
      </div>

      {/* Grid of Doctor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDoctors.map((doc) => (
          <div 
            key={doc.id}
            className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-6 hover:shadow-md transition duration-200 flex flex-col justify-between h-56"
          >
            {/* Top row */}
            <div className="flex justify-between items-start">
              <div className="p-3 bg-[#f0effc] text-[#5e5adb] rounded-2xl">
                <Stethoscope className="h-6 w-6" />
              </div>
              
              <div className="flex space-x-2 text-slate-400">
                <button 
                  onClick={() => handleOpenDetail(doc)}
                  className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#5e5adb] rounded-lg transition"
                  title="View Details"
                >
                  <Eye className="h-4.5 w-4.5" />
                </button>
                <button 
                  onClick={() => handleEditDoctor(doc)}
                  className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-amber-500 rounded-lg transition"
                  title="Edit"
                >
                  <Edit2 className="h-4.5 w-4.5" />
                </button>
                <button 
                  onClick={() => handleDeleteDoctor(doc.id)}
                  className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-rose-500 rounded-lg transition"
                  title="Delete"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Profile info */}
            <div className="mt-4">
              <h4 className="text-[17px] font-extrabold text-[#1a183d] dark:text-slate-100 leading-tight">
                {doc.name}
              </h4>
              <p className="text-[10px] font-bold text-[#5e5adb] uppercase tracking-wider mt-1">
                {doc.specialty}
              </p>
              
              <div className="flex items-center text-xs text-slate-400 mt-3.5 space-x-1">
                <MapPin className="h-3.5 w-3.5 text-slate-350" />
                <span>{doc.hospital?.name || 'Clinic'}, {doc.city}</span>
              </div>
            </div>

            {/* Stats row */}
            <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-50 dark:border-slate-850 pt-3 mt-4">
              <span>Visits: <strong className="text-[#1a183d] dark:text-slate-200">{doc.interaction_count || 0}</strong></span>
              <span>Last visit: <strong>{doc.last_visit ? doc.last_visit.split('T')[0] : 'Never'}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal 1: Add HCP */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[32px] max-w-lg w-full p-8 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 border border-slate-100">
            <button 
              onClick={() => { setIsModalOpen(false); resetForm(); }}
              className="absolute top-6 right-6 p-1.5 hover:bg-slate-50 rounded-xl text-slate-400 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-extrabold text-[#1a183d] dark:text-slate-100">
              {modalMode === 'edit' ? 'Edit Healthcare Professional' : 'Add New Healthcare Professional'}
            </h3>
            
            <form onSubmit={handleFormSubmit} className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">HCP Name</label>
                  <input
                    type="text"
                    required
                    value={newDoctor.name}
                    onChange={(e) => setNewDoctor({...newDoctor, name: e.target.value})}
                    placeholder="e.g. Dr. Jane Doe"
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Specialty</label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomSpecialty(!isCustomSpecialty);
                        if (!isCustomSpecialty) {
                          setCustomSpecialty('');
                          setNewDoctor({ ...newDoctor, specialty: specialties[0] || 'Cardiologist' });
                        }
                      }}
                      className="text-[10px] font-bold text-[#5e5adb] hover:underline"
                    >
                      {isCustomSpecialty ? "Select list" : "+ Custom"}
                    </button>
                  </div>
                  {isCustomSpecialty ? (
                    <input
                      type="text"
                      required
                      value={customSpecialty}
                      onChange={(e) => setCustomSpecialty(e.target.value)}
                      placeholder="e.g. Dermatologist"
                      className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700 dark:text-slate-200"
                    />
                  ) : (
                    <select
                      value={newDoctor.specialty}
                      onChange={(e) => setNewDoctor({...newDoctor, specialty: e.target.value})}
                      className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700 dark:text-slate-200"
                    >
                      {specialties.map(spec => (
                        <option key={spec} value={spec}>{spec}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hospital/Clinic</label>
                  <input
                    type="text"
                    required
                    value={newDoctor.hospital_name}
                    onChange={(e) => setNewDoctor({...newDoctor, hospital_name: e.target.value})}
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">City</label>
                  <input
                    type="text"
                    required
                    value={newDoctor.city}
                    onChange={(e) => setNewDoctor({...newDoctor, city: e.target.value})}
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone</label>
                  <input
                    type="text"
                    value={newDoctor.phone}
                    onChange={(e) => setNewDoctor({...newDoctor, phone: e.target.value})}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email</label>
                  <input
                    type="email"
                    value={newDoctor.email}
                    onChange={(e) => setNewDoctor({...newDoctor, email: e.target.value})}
                    placeholder="doctor@hospital.com"
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Interested Brands (Comma Separated)</label>
                <input
                  type="text"
                  value={newDoctor.products_interested}
                  onChange={(e) => setNewDoctor({...newDoctor, products_interested: e.target.value})}
                  placeholder="Product A, Product B"
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                />
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); resetForm(); }}
                  className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-xs rounded-2xl border border-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white font-bold text-xs rounded-2xl shadow-md"
                >
                  {modalMode === 'edit' ? 'Save Changes' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: HCP Details */}
      {isDetailOpen && selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[32px] max-w-lg w-full p-8 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 border border-slate-100">
            <button 
              onClick={() => setIsDetailOpen(false)}
              className="absolute top-6 right-6 p-1.5 hover:bg-slate-50 rounded-xl text-slate-400 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-4">
              <div className="p-4 bg-[#f0effc] text-[#5e5adb] rounded-[22px]">
                <Stethoscope className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-[#1a183d] dark:text-slate-100">{selectedDoctor.name}</h3>
                <p className="text-xs font-bold text-[#5e5adb] uppercase tracking-wider">{selectedDoctor.specialty}</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-slate-100/60 pt-6">
              <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-355 text-xs">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span><strong>Hospital:</strong> {selectedDoctor.hospital?.name || 'Apollo Hospital'}, {selectedDoctor.city}, {selectedDoctor.state}</span>
              </div>
              <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-355 text-xs">
                <Phone className="h-4 w-4 text-slate-400" />
                <span><strong>Phone:</strong> {selectedDoctor.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-355 text-xs">
                <Mail className="h-4 w-4 text-slate-400" />
                <span><strong>Email:</strong> {selectedDoctor.email || 'N/A'}</span>
              </div>
              <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-355 text-xs">
                <CheckCircle className="h-4 w-4 text-slate-400" />
                <span><strong>Interested Brands:</strong> {selectedDoctor.products_interested ? (Array.isArray(selectedDoctor.products_interested) ? selectedDoctor.products_interested.join(', ') : selectedDoctor.products_interested) : 'None'}</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100/60">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">AI Insight Notes</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed bg-[#f9f8fe] p-4 rounded-2xl border border-slate-50">
                {selectedDoctor.ai_notes || 'No AI summarized records loaded yet. Log interactions to build detailed profiling records.'}
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default HCPModule;
