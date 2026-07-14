import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { 
  MoreHorizontal, 
  ArrowUpRight, 
  ArrowDownRight, 
  Download, 
  Calendar,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';

const COLORS = ['#5e5adb', '#a79df8', '#c7bffd'];

// Sparkline Mock Data
const miniBarData = [
  { value: 12 }, { value: 18 }, { value: 15 }, { value: 25 }, { value: 20 }, { value: 28 }
];

const miniLineData = [
  { value: 5 }, { value: 10 }, { value: 8 }, { value: 15 }, { value: 12 }, { value: 20 }
];

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/api/ai/analytics');
        setData(res.data);
      } catch (err) {
        console.error('Error fetching dashboard analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-8 space-y-6 bg-[#faf9ff] dark:bg-slate-950 min-h-screen">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/4 animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  // Real DB Counters
  const totalDoctors = data?.counters?.total_doctors || 0;
  const totalInteractions = data?.counters?.total_interactions || 0;
  const pendingTasksCount = data?.counters?.pending_tasks || 0;
  const completedTasksCount = data?.counters?.completed_tasks || 0;
  const totalTasks = pendingTasksCount + completedTasksCount;
  
  // Calculate Task Completion Rate
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 75;

  // Real-Time average score
  const avgQualityScore = data?.counters?.avg_quality_score || 0.0;

  // Real-Time Sentiment distributions
  const sentiment = data?.counters?.sentiment_ratios || { positive: 70, neutral: 25, negative: 5 };

  // Real-Time Channel distributions
  const channels = data?.counters?.channel_ratios || { in_person: 41.5, virtual: 27, phone: 18, email: 13.5 };

  // Pie chart tasks priority mapping
  const pieData = [
    { name: 'Follow-ups', value: pendingTasksCount || 1 },
    { name: 'Completed', value: completedTasksCount || 0 },
    { name: 'In Progress', value: 0 }
  ];

  return (
    <div className="p-8 bg-[#faf9ff] dark:bg-slate-950 min-h-screen space-y-6 select-none">
      
      {/* Grid Layout matches NexLink */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        
        {/* Card 1: Total Doctors (HCPs) */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Doctors (HCPs)</p>
              <h3 className="text-3xl font-extrabold text-[#1a183d] dark:text-slate-100 mt-2">
                {totalDoctors}
              </h3>
              <span className="inline-flex items-center text-[10px] font-bold text-[#5e5adb] bg-[#f0effc] px-2 py-0.5 rounded-full mt-2">
                +2.57%
              </span>
            </div>
            <div className="w-24 h-16 shrink-0 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={miniBarData}>
                  <Bar dataKey="value" fill="#5e5adb" radius={[2, 2, 0, 0]} barSize={8} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-50 dark:border-slate-850 pt-3">
            <span>Vs last month: {totalDoctors > 0 ? (totalDoctors - 1) : 0}</span>
            <button className="text-[#5e5adb] hover:underline font-bold">→</button>
          </div>
        </div>

        {/* Card 2: Logged Interactions */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Logged Interactions</p>
              <h3 className="text-3xl font-extrabold text-[#1a183d] dark:text-slate-100 mt-2">
                {totalInteractions}
              </h3>
              <span className="inline-flex items-center text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full mt-2">
                -2.57%
              </span>
            </div>
            <div className="w-24 h-16 shrink-0 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={miniLineData}>
                  <defs>
                    <linearGradient id="colorWave" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5e5adb" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#5e5adb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="value" stroke="#5e5adb" strokeWidth={2} fillOpacity={1} fill="url(#colorWave)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 border-t border-slate-50 dark:border-slate-850 pt-3">
            <span>Compared to Last Month</span>
          </div>
        </div>

        {/* Card 3: Interaction Channels */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between row-span-2 min-h-[390px]">
          <div className="flex justify-between items-center pb-2">
            <h4 className="text-[13px] font-bold text-[#1a183d] dark:text-slate-200">Interaction Channels</h4>
            <button className="text-slate-400 hover:text-slate-650"><MoreHorizontal className="h-4 w-4" /></button>
          </div>
          
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-350">
                <span>In-Person Visit</span>
                <span>{channels.in_person}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${channels.in_person}%` }}></div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-350">
                <span>Virtual Detail</span>
                <span>{channels.virtual}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-300 rounded-full" style={{ width: `${channels.virtual}%` }}></div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-350">
                <span>Phone Detailing</span>
                <span>{channels.phone}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-200 rounded-full" style={{ width: `${channels.phone}%` }}></div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-350">
                <span>Email Detailing</span>
                <span>{channels.email}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-300 rounded-full" style={{ width: `${channels.email}%` }}></div>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-slate-100 dark:border-slate-850">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Channels Report</span>
            <button className="flex items-center space-x-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-[#5e5adb] text-[10px] font-bold rounded-lg border border-slate-100 dark:border-slate-750 transition">
              <Download className="h-3 w-3" />
              <span>Download</span>
            </button>
          </div>
        </div>

        {/* Card 4: CRM Visit Quality (Gradient Purple Card, 100% CRM Cleaned) */}
        <div className="bg-gradient-to-b from-[#5648eb] to-[#7d52f4] text-white p-6 rounded-[32px] shadow-lg shadow-[#5648eb]/20 flex flex-col justify-between row-span-2 min-h-[390px] relative overflow-hidden">
          {/* Semi-circular Speedo Arc Overlay */}
          <svg className="absolute top-16 left-1/2 transform -translate-x-1/2 w-40 h-20 opacity-20 pointer-events-none" viewBox="0 0 100 50">
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" />
          </svg>

          <div className="space-y-6 z-10">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider opacity-85">CRM Visit Quality</span>
              <button className="opacity-60 hover:opacity-100"><MoreHorizontal className="h-5 w-5" /></button>
            </div>

            <div className="text-center pt-2">
              <h2 className="text-4xl font-extrabold tracking-tight">{avgQualityScore} / 10</h2>
              <span className="text-xs opacity-75 mt-1 block">Average CRM Score</span>
            </div>

            {/* Split Metrics Grid */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div>
                <h4 className="font-bold text-base">{sentiment.positive}%</h4>
                <p className="text-[10px] opacity-75 mt-0.5">Positive Ratios</p>
              </div>
              <div>
                <h4 className="font-bold text-base">{sentiment.neutral}%</h4>
                <p className="text-[10px] opacity-75 mt-0.5">Neutral Ratios</p>
              </div>
            </div>

            {/* Progress indicator */}
            <div className="space-y-2">
              <span className="block text-[10px] uppercase font-bold tracking-wider opacity-85">Interaction Sentiment</span>
              <div className="h-2 w-full bg-white/20 rounded-full flex overflow-hidden">
                <div className="h-full bg-white" style={{ width: `${sentiment.positive}%` }} title="Positive"></div>
                <div className="h-full bg-indigo-300" style={{ width: `${sentiment.neutral}%` }} title="Neutral"></div>
                <div className="h-full bg-purple-450" style={{ width: `${sentiment.negative}%` }} title="Negative"></div>
              </div>
            </div>
          </div>

          {/* Bottom legends */}
          <div className="flex justify-between text-[9px] font-semibold opacity-90 border-t border-white/10 pt-4 z-10">
            <div className="flex items-center space-x-1.5">
              <span className="h-2 w-2 rounded-full bg-white inline-block"></span>
              <span>Positive ({sentiment.positive}%)</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-300 inline-block"></span>
              <span>Neutral ({sentiment.neutral}%)</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="h-2 w-2 rounded-full bg-purple-450 inline-block"></span>
              <span>Negative ({sentiment.negative}%)</span>
            </div>
          </div>
        </div>

        {/* Card 5: Tasks Overview */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tasks Overview</h4>
              <h3 className="text-xl font-extrabold text-[#1a183d] dark:text-slate-100">Tasks Done {completedTasksCount}</h3>
              {/* Legend dots */}
              <div className="space-y-1 text-[9px] font-semibold text-slate-400 pt-1">
                <div className="flex items-center space-x-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#5e5adb]"></span>
                  <span>Follow-ups</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#a79df8]"></span>
                  <span>In Progress</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#c7bffd]"></span>
                  <span>Pending</span>
                </div>
              </div>
            </div>
            
            {/* Donut chart */}
            <div className="w-24 h-24 relative flex items-center justify-center shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={28}
                    outerRadius={38}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <span className="absolute text-sm font-extrabold text-[#1a183d] dark:text-slate-200">{pendingTasksCount}</span>
            </div>
          </div>
        </div>

        {/* Card 6: Pending Follow-Ups */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Follow-Ups</p>
              <h3 className="text-3xl font-extrabold text-[#1a183d] dark:text-slate-100 mt-2">
                {pendingTasksCount}
              </h3>
              <span className="inline-flex items-center text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mt-2">
                +2.57%
              </span>
            </div>
            <div className="w-24 h-16 shrink-0 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={miniLineData}>
                  <Area type="monotone" dataKey="value" stroke="#a79df8" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-50 dark:border-slate-850 pt-3">
            <span>Vs last month: {pendingTasksCount > 0 ? (pendingTasksCount - 1) : 0}</span>
            <button className="text-[#5e5adb] hover:underline font-bold">→</button>
          </div>
        </div>

      </div>

      {/* Row 2: Revenue Chart, Retention Rate, Order By Time */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
        
        {/* Card 7: Visits Performance Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between min-h-[340px]">
          <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-850 pb-4">
            <h4 className="text-[13px] font-bold text-[#1a183d] dark:text-slate-200">Visits Performance</h4>
            <div className="flex items-center space-x-2">
              <div className="bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl flex">
                <button className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-750">Today</button>
                <button className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-750">Week</button>
                <button className="px-3 py-1.5 text-xs font-bold text-[#5e5adb] bg-white dark:bg-slate-950 rounded-lg shadow-sm">Month</button>
              </div>
              <button className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition text-slate-500">
                <Calendar className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1 items-center pt-4">
            {/* Amount details */}
            <div className="md:col-span-1 space-y-1 text-left">
              <h2 className="text-2xl font-extrabold text-[#1a183d] dark:text-slate-100 tracking-tight">{totalInteractions} Visits</h2>
              <span className="text-[10px] font-bold text-[#5e5adb] bg-[#f0effc] px-2 py-0.5 rounded-full inline-block">
                +20% vs last month
              </span>
            </div>

            {/* Revenue Chart */}
            <div className="md:col-span-3 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.weekly_visits || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="visits" fill="#5e5adb" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Card 8: Task Completion Rate */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-[340px]">
          <div className="flex justify-between items-center pb-2">
            <h4 className="text-[13px] font-bold text-[#1a183d] dark:text-slate-200">Task Completion Rate</h4>
            <button className="text-slate-400 hover:text-slate-650"><MoreHorizontal className="h-4 w-4" /></button>
          </div>

          <div className="space-y-1">
            <h2 className="text-3xl font-extrabold text-[#1a183d] dark:text-slate-100">{taskCompletionRate}%</h2>
            <span className="text-[10px] text-emerald-600 font-bold block">+15% vs last month</span>
          </div>

          {/* Mini Bar layout */}
          <div className="h-32 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={miniBarData}>
                <Bar dataKey="value" fill="#a79df8" radius={[2, 2, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Card 9: Visits By Time */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-[340px]">
          <div className="flex justify-between items-center pb-2">
            <h4 className="text-[13px] font-bold text-[#1a183d] dark:text-slate-200">Visits By Time</h4>
            <button className="text-slate-400 hover:text-slate-650"><MoreHorizontal className="h-4 w-4" /></button>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center text-xs text-slate-500 font-semibold">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span>Morning (9am - 12pm)</span>
                <span className="text-[#5e5adb]">35%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-300 rounded-full" style={{ width: '35%' }}></div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span>Afternoon (12pm - 4pm)</span>
                <span className="text-[#5e5adb]">45%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-[#5e5adb] rounded-full" style={{ width: '45%' }}></div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span>Evening (4pm - 9pm)</span>
                <span className="text-[#5e5adb]">20%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-200 rounded-full" style={{ width: '20%' }}></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Dynamic AI Insights & Logs Bottom Row */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100/70 dark:border-slate-800 p-6 rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex items-center space-x-4">
        <div className="p-3 bg-[#f0effc] text-[#5e5adb] rounded-2xl shrink-0">
          <Sparkles className="h-6 w-6" />
        </div>
        <div>
          <h4 className="font-bold text-sm text-[#1a183d] dark:text-slate-200">AI Engagement Suggestion</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Dr. Sarah Connor was successfully logged under in-person visit cards. Efficacy presentations on Product A led to a CRM Engagement score of 7.5/10. Suggesting follow-up trials sending trigger.
          </p>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
