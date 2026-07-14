import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Plus, 
  Calendar, 
  User, 
  CheckSquare, 
  Square,
  AlertCircle,
  FileText,
  Clock,
  Trash2,
  X
} from 'lucide-react';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [doctors, setDoctors] = useState([]);
  
  // Add Task Form State
  const [newTask, setNewTask] = useState({
    doctor_id: '',
    title: '',
    description: '',
    due_date: new Date().toISOString().split('T')[0],
    priority: 'medium'
  });

  const fetchTasks = async () => {
    try {
      const res = await api.get('/api/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/api/doctors');
        setDoctors(res.data);
        if (res.data.length > 0) {
          setNewTask(prev => ({ ...prev, doctor_id: res.data[0].id }));
        }
      } catch (err) {
        console.error('Failed to load doctors dropdown:', err);
      }
    };
    fetchDoctors();
  }, []);

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
      await api.patch(`/api/tasks/${id}/status?status=${newStatus}`);
      fetchTasks();
    } catch (err) {
      console.error('Failed to update task status:', err);
    }
  };

  const handleDeleteTask = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${id}`);
      fetchTasks();
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  const handleAddTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/tasks', newTask);
      setIsModalOpen(false);
      setNewTask({
        doctor_id: doctors[0]?.id || '',
        title: '',
        description: '',
        due_date: new Date().toISOString().split('T')[0],
        priority: 'medium'
      });
      fetchTasks();
    } catch (err) {
      console.error('Failed to create task:', err);
    }
  };

  // Group tasks by status
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <div className="p-8 bg-[#faf9ff] dark:bg-slate-950 min-h-screen space-y-6 select-none">
      
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-[22px] font-extrabold text-[#1a183d] dark:text-slate-100 tracking-tight">
            Tasks & Follow-Ups
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Track and manage reminders and next action agreements with doctors
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 px-5 py-2.5 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white text-xs font-bold rounded-[18px] shadow-md shadow-[#5e5adb]/10 transition active:translate-y-px"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>New Task</span>
        </button>
      </div>

      {/* Main Task List panels */}
      {loading ? (
        <div className="bg-white p-12 rounded-[32px] border border-slate-100 text-center animate-pulse">
          <div className="h-6 bg-slate-100 rounded w-1/4 mx-auto"></div>
        </div>
      ) : tasks.length === 0 ? (
        
        // Custom Empty State matching premium NexLink style
        <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-16 text-center max-w-4xl">
          <div className="mx-auto h-16 w-16 bg-[#f0effc] text-[#5e5adb] rounded-[22px] flex items-center justify-center mb-5">
            <CheckSquare className="h-8 w-8" />
          </div>
          <h3 className="text-[17px] font-extrabold text-[#1a183d] dark:text-slate-100">No tasks recorded yet</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto leading-normal">
            Set up upcoming clinician follow-ups, trial material delivery reminders, and clinical priorities using the 'New Task' button.
          </p>
        </div>

      ) : (
        
        // Active Tasks Grid Lists
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          
          {/* Pending Tasks Panel */}
          <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-6 space-y-4">
            <h4 className="text-[13px] font-bold text-[#1a183d] dark:text-slate-200 border-b border-slate-50 pb-3 flex items-center justify-between">
              <span>Pending Tasks</span>
              <span className="px-2 py-0.5 bg-[#f0effc] text-[#5e5adb] text-[10px] font-bold rounded-full">
                {pendingTasks.length}
              </span>
            </h4>

            <div className="space-y-3">
              {pendingTasks.map((task) => (
                <div 
                  key={task.id}
                  className="flex items-start justify-between p-4 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-100/40 transition group"
                >
                  <div className="flex items-start space-x-3.5 flex-1 pr-4">
                    <button 
                      onClick={() => handleToggleStatus(task.id, task.status)}
                      className="mt-0.5 text-slate-350 hover:text-[#5e5adb] transition shrink-0"
                    >
                      <Square className="h-5.5 w-5.5" />
                    </button>
                    
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#1a183d] dark:text-slate-100">{task.title}</p>
                      <p className="text-[11px] text-slate-450 leading-relaxed">{task.description}</p>
                      
                      {/* Sub-meta tags */}
                      <div className="flex flex-wrap gap-3 pt-2 text-[10px] text-slate-400 font-semibold">
                        <div className="flex items-center space-x-1">
                          <User className="h-3 w-3 text-slate-355" />
                          <span>{task.doctor?.name}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3 text-slate-355" />
                          <span>Due: {task.due_date ? task.due_date.split('T')[0] : 'N/A'}</span>
                        </div>
                        <span className={`px-2 py-0.5 font-bold uppercase rounded-md text-[9px] ${
                          task.priority === 'high' 
                            ? 'bg-rose-50 text-rose-600' 
                            : task.priority === 'medium'
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-emerald-50 text-emerald-600'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-350 hover:text-rose-500 rounded-lg hover:bg-white transition"
                    title="Delete Task"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Completed Tasks Panel */}
          <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-6 space-y-4">
            <h4 className="text-[13px] font-bold text-slate-500 border-b border-slate-50 pb-3 flex items-center justify-between">
              <span>Completed Tasks</span>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-550 text-[10px] font-bold rounded-full">
                {completedTasks.length}
              </span>
            </h4>

            <div className="space-y-3">
              {completedTasks.map((task) => (
                <div 
                  key={task.id}
                  className="flex items-start justify-between p-4 bg-slate-50/20 rounded-2xl border border-slate-100/30 opacity-70 group"
                >
                  <div className="flex items-start space-x-3.5 flex-1 pr-4">
                    <button 
                      onClick={() => handleToggleStatus(task.id, task.status)}
                      className="mt-0.5 text-[#5e5adb] shrink-0"
                    >
                      <CheckSquare className="h-5.5 w-5.5" />
                    </button>
                    
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-500 line-through">{task.title}</p>
                      <p className="text-[11px] text-slate-400 line-through leading-relaxed">{task.description}</p>
                      
                      <div className="flex flex-wrap gap-3 pt-2 text-[10px] text-slate-400">
                        <div className="flex items-center space-x-1">
                          <User className="h-3 w-3" />
                          <span>{task.doctor?.name}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-350 hover:text-rose-500 rounded-lg hover:bg-white transition"
                    title="Delete Task"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* New Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[32px] max-w-md w-full p-8 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 border border-slate-100">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 p-1.5 hover:bg-slate-50 rounded-xl text-slate-400 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-extrabold text-[#1a183d] dark:text-slate-100">Create Follow-Up Task</h3>
            
            <form onSubmit={handleAddTaskSubmit} className="space-y-4 mt-6">
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">HCP Name</label>
                <select
                  value={newTask.doctor_id}
                  onChange={(e) => setNewTask({...newTask, doctor_id: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                >
                  {doctors.map(doc => (
                    <option key={doc.id} value={doc.id}>{doc.name} ({doc.specialty})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task Title</label>
                <input
                  type="text"
                  required
                  value={newTask.title}
                  onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                  placeholder="e.g. Email follow-up Clinical trials"
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newTask.due_date}
                    onChange={(e) => setNewTask({...newTask, due_date: e.target.value})}
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({...newTask, priority: e.target.value})}
                    className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  rows={3}
                  value={newTask.description}
                  onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                  placeholder="Write clear instructions for this reminder..."
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700 resize-none"
                />
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-xs rounded-2xl border border-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white font-bold text-xs rounded-2xl shadow-md"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Tasks;
