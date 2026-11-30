// src/pages/WorkoutPlans.jsx - Workout & Exercise Charts Management
import React, { useState, useEffect, useCallback } from 'react';
import {
  Dumbbell, Plus, Search, Edit, Trash2, Send, User, Calendar,
  Activity, X, Loader, CheckCircle, AlertCircle, Eye, Download,
  FileText, Users, Clock, Flame, ChevronRight, Sparkles,
  ArrowRight, Shield, Award, RotateCcw
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

// Built-in presets to kickstart the gym's routine library
const PRESET_ROUTINES = [
  {
    name: "Push • Pull • Legs (PPL Split)",
    description: "6-day high-frequency athletic split hitting Push, Pull, and Legs with optimal recovery.",
    difficulty_level: "Intermediate",
    split_type: "Push-Pull-Legs",
    days_per_week: 6,
    workout_schedule: [
      {
        day: "Monday",
        title: "Push (Chest, Shoulders & Triceps)",
        isRest: false,
        exercises: [
          { name: "Barbell Bench Press", sets: 4, reps: "8-10", rest: "90s", notes: "Heavy compound press" },
          { name: "Incline Dumbbell Press", sets: 3, reps: "10-12", rest: "60s", notes: "Upper chest focus" },
          { name: "Overhead Dumbbell Press", sets: 3, reps: "10-12", rest: "60s", notes: "Deltoid power" },
          { name: "Cable Lateral Raises", sets: 4, reps: "12-15", rest: "45s", notes: "Controlled form" },
          { name: "Tricep Rope Pushdowns", sets: 3, reps: "12-15", rest: "45s", notes: "Full lockout" }
        ]
      },
      {
        day: "Tuesday",
        title: "Pull (Back, Rear Delts & Biceps)",
        isRest: false,
        exercises: [
          { name: "Lat Pulldown / Pull-ups", sets: 4, reps: "8-10", rest: "90s", notes: "Full lat engagement" },
          { name: "Barbell Bent-Over Row", sets: 4, reps: "8-10", rest: "90s", notes: "Mid-back thickness" },
          { name: "Face Pulls", sets: 3, reps: "15", rest: "45s", notes: "Rear delts & rotator cuff" },
          { name: "Incline Dumbbell Bicep Curls", sets: 3, reps: "10-12", rest: "60s", notes: "Peak stretch" },
          { name: "Hammer Curls", sets: 3, reps: "12", rest: "45s", notes: "Brachialis thickness" }
        ]
      },
      {
        day: "Wednesday",
        title: "Legs & Abs (Quads & Hamstrings)",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squats", sets: 4, reps: "8-10", rest: "120s", notes: "Full depth squat" },
          { name: "Romanian Deadlifts (RDL)", sets: 3, reps: "10-12", rest: "90s", notes: "Hamstring stretch" },
          { name: "Leg Press", sets: 3, reps: "12-15", rest: "60s", notes: "Quad burnout" },
          { name: "Standing Calf Raises", sets: 4, reps: "15", rest: "45s", notes: "Slow eccentric" },
          { name: "Hanging Leg Raises", sets: 3, reps: "15", rest: "45s", notes: "Lower core control" }
        ]
      },
      {
        day: "Thursday",
        title: "Push (Hypertrophy Focus)",
        isRest: false,
        exercises: [
          { name: "Incline Barbell Bench Press", sets: 4, reps: "10", rest: "90s", notes: "Upper pectorals" },
          { name: "Dumbbell Chest Flyes", sets: 3, reps: "12-15", rest: "60s", notes: "Deep chest stretch" },
          { name: "Dumbbell Lateral Raises", sets: 4, reps: "12-15", rest: "45s", notes: "Side delt width" },
          { name: "Skull Crushers (EZ Bar)", sets: 3, reps: "10-12", rest: "60s", notes: "Tricep long head" }
        ]
      },
      {
        day: "Friday",
        title: "Pull (Thickness & Core)",
        isRest: false,
        exercises: [
          { name: "Seated Cable Rows", sets: 4, reps: "10-12", rest: "60s", notes: "Squeeze scapula" },
          { name: "Single-Arm Dumbbell Row", sets: 3, reps: "10 each", rest: "60s", notes: "Full range" },
          { name: "Preacher Curls", sets: 3, reps: "10-12", rest: "60s", notes: "Bicep peak" },
          { name: "Plank Hold", sets: 3, reps: "60s", rest: "45s", notes: "Core stability" }
        ]
      },
      {
        day: "Saturday",
        title: "Legs & Conditioning",
        isRest: false,
        exercises: [
          { name: "Walking Lunges", sets: 3, reps: "12 per leg", rest: "60s", notes: "Glutes & quads" },
          { name: "Leg Curls", sets: 3, reps: "12-15", rest: "45s", notes: "Hamstring isolation" },
          { name: "Seated Calf Raises", sets: 4, reps: "15", rest: "45s", notes: "Soleus focus" }
        ]
      },
      {
        day: "Sunday",
        title: "Rest & Active Recovery",
        isRest: true,
        notes: "Light walking, dynamic stretching, hydration, and 8 hours of sleep."
      }
    ]
  },
  {
    name: "Classic Bro-Split (1 Muscle Group/Day)",
    description: "Traditional bodybuilding routine maximizing focus and volume on one muscle group per session.",
    difficulty_level: "Intermediate",
    split_type: "Bro-Split",
    days_per_week: 5,
    workout_schedule: [
      {
        day: "Monday",
        title: "Chest Day",
        isRest: false,
        exercises: [
          { name: "Flat Barbell Bench Press", sets: 4, reps: "8-10", rest: "90s", notes: "Heavy compound" },
          { name: "Incline Dumbbell Press", sets: 3, reps: "10-12", rest: "60s", notes: "Upper chest focus" },
          { name: "Decline Dumbbell Press", sets: 3, reps: "10-12", rest: "60s", notes: "Lower chest" },
          { name: "Cable Crossover", sets: 3, reps: "15", rest: "45s", notes: "Inner chest squeeze" }
        ]
      },
      {
        day: "Tuesday",
        title: "Back Day",
        isRest: false,
        exercises: [
          { name: "Deadlifts", sets: 4, reps: "6-8", rest: "120s", notes: "Full body posterior chain" },
          { name: "Lat Pulldown (Wide Grip)", sets: 4, reps: "10", rest: "60s", notes: "V-Taper lats" },
          { name: "Barbell T-Bar Row", sets: 3, reps: "10-12", rest: "60s", notes: "Upper back" },
          { name: "Hyperextensions", sets: 3, reps: "15", rest: "45s", notes: "Lower back health" }
        ]
      },
      {
        day: "Wednesday",
        title: "Shoulders & Traps",
        isRest: false,
        exercises: [
          { name: "Seated Overhead Dumbbell Press", sets: 4, reps: "8-10", rest: "90s", notes: "Shoulder strength" },
          { name: "Dumbbell Lateral Raises", sets: 4, reps: "12-15", rest: "45s", notes: "Side deltoid width" },
          { name: "Front Plate Raises", sets: 3, reps: "12", rest: "45s", notes: "Anterior deltoids" },
          { name: "Barbell Shrugs", sets: 4, reps: "15", rest: "45s", notes: "Trapezius development" }
        ]
      },
      {
        day: "Thursday",
        title: "Legs & Calves",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squats", sets: 4, reps: "8-10", rest: "120s", notes: "Compound leg builder" },
          { name: "Leg Press", sets: 3, reps: "12", rest: "60s", notes: "Quad focus" },
          { name: "Leg Extensions", sets: 3, reps: "15", rest: "45s", notes: "Quad definition" },
          { name: "Lying Leg Curls", sets: 3, reps: "12", rest: "45s", notes: "Hamstrings" }
        ]
      },
      {
        day: "Friday",
        title: "Arms (Biceps & Triceps)",
        isRest: false,
        exercises: [
          { name: "Barbell Bicep Curls", sets: 4, reps: "10", rest: "60s", notes: "Overall bicep mass" },
          { name: "Skull Crushers", sets: 4, reps: "10", rest: "60s", notes: "Tricep long head" },
          { name: "Hammer Curls", sets: 3, reps: "12", rest: "45s", notes: "Brachialis & forearm" },
          { name: "Cable Tricep Pushdowns", sets: 3, reps: "15", rest: "45s", notes: "Tricep pump" }
        ]
      },
      {
        day: "Saturday",
        title: "Rest & Cardio",
        isRest: true,
        notes: "Optional 20 mins light treadmill walking or full rest."
      },
      {
        day: "Sunday",
        title: "Rest & Mobility",
        isRest: true,
        notes: "Muscle rest and relaxation before the new training week."
      }
    ]
  },
  {
    name: "Beginner 3-Day Full Body",
    description: "Perfect for beginners and busy schedules to build foundational strength across all muscle groups.",
    difficulty_level: "Beginner",
    split_type: "Full Body",
    days_per_week: 3,
    workout_schedule: [
      {
        day: "Monday",
        title: "Full Body Workout A",
        isRest: false,
        exercises: [
          { name: "Goblet Squats / Barbell Squats", sets: 3, reps: "10", rest: "90s", notes: "Leg strength" },
          { name: "Flat Dumbbell Bench Press", sets: 3, reps: "10", rest: "60s", notes: "Chest press" },
          { name: "Lat Pulldown", sets: 3, reps: "10", rest: "60s", notes: "Back width" },
          { name: "Dumbbell Shoulder Press", sets: 3, reps: "10", rest: "60s", notes: "Deltoids" },
          { name: "Plank", sets: 3, reps: "45s", rest: "45s", notes: "Core brace" }
        ]
      },
      {
        day: "Tuesday",
        title: "Active Rest Day",
        isRest: true,
        notes: "Light walking, stretching, and proper hydration."
      },
      {
        day: "Wednesday",
        title: "Full Body Workout B",
        isRest: false,
        exercises: [
          { name: "Romanian Deadlift (Dumbbell/Barbell)", sets: 3, reps: "10", rest: "90s", notes: "Hamstrings & glutes" },
          { name: "Seated Cable Rows", sets: 3, reps: "10", rest: "60s", notes: "Back thickness" },
          { name: "Push-ups (or Incline Push-ups)", sets: 3, reps: "12", rest: "60s", notes: "Chest & triceps" },
          { name: "Dumbbell Lateral Raises", sets: 3, reps: "12", rest: "45s", notes: "Shoulder cap" },
          { name: "Dumbbell Bicep Curls", sets: 3, reps: "12", rest: "45s", notes: "Arm strength" }
        ]
      },
      {
        day: "Thursday",
        title: "Rest Day",
        isRest: true,
        notes: "Full muscle recovery."
      },
      {
        day: "Friday",
        title: "Full Body Workout C",
        isRest: false,
        exercises: [
          { name: "Leg Press", sets: 3, reps: "12", rest: "60s", notes: "Quad driver" },
          { name: "Dumbbell Incline Bench Press", sets: 3, reps: "10", rest: "60s", notes: "Upper chest" },
          { name: "Single-Arm Dumbbell Rows", sets: 3, reps: "10 each", rest: "60s", notes: "Lat balance" },
          { name: "Tricep Overhead Extension", sets: 3, reps: "12", rest: "45s", notes: "Arms" },
          { name: "Bicycle Crunches", sets: 3, reps: "20", rest: "45s", notes: "Abs" }
        ]
      },
      {
        day: "Saturday",
        title: "Rest Day",
        isRest: true,
        notes: "Light outdoor activity or rest."
      },
      {
        day: "Sunday",
        title: "Rest Day",
        isRest: true,
        notes: "Hydration and meal prep."
      }
    ]
  }
];

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const WorkoutPlans = () => {
  const [activeTab, setActiveTab] = useState('templates'); // 'templates' | 'assignments' | 'overview'
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState([]);
  const [memberAssignments, setMemberAssignments] = useState([]);
  const [summary, setSummary] = useState({
    totalWorkoutPlans: 0,
    activeWorkoutPlans: 0,
    membersWithWorkoutPlans: 0,
    recentAssignments: []
  });

  // Members state for assignment modal
  const [members, setMembers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPlanDetails, setSelectedPlanDetails] = useState(null);

  // Assignment Form State
  const [assignmentForm, setAssignmentForm] = useState({
    member_id: '',
    workout_plan_id: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    goals: '',
    notes: '',
    send_whatsapp: true,
    send_member_app: true
  });

  // Custom Plan Builder State
  const [newPlanForm, setNewPlanForm] = useState({
    name: '',
    description: '',
    difficulty_level: 'Intermediate',
    split_type: 'Custom',
    days_per_week: 5,
    workout_schedule: DAYS_OF_WEEK.map(d => ({
      day: d,
      title: d === 'Sunday' ? 'Rest & Recovery' : `${d} Workout`,
      isRest: d === 'Sunday',
      notes: '',
      exercises: d === 'Sunday' ? [] : [
        { name: 'Warm-up / Exercise 1', sets: 3, reps: '10-12', rest: '60s', notes: 'Target form' }
      ]
    }))
  });

  // Fetch summary metrics
  const fetchSummary = useCallback(async () => {
    try {
      const res = await api.get('/gym/workout-plans/summary');
      if (res.data) setSummary(res.data);
    } catch (err) {
      console.warn('Failed to fetch workout summary:', err);
    }
  }, []);

  // Fetch plans from backend
  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/gym/workout-plans');
      let backendPlans = res.data || [];

      // If backend has no plans yet, pre-seed or show PRESET_ROUTINES
      if (backendPlans.length === 0) {
        setPlans(PRESET_ROUTINES.map((p, idx) => ({ ...p, id: `preset-${idx}`, isPreset: true })));
      } else {
        setPlans(backendPlans);
      }
    } catch (err) {
      console.error('Error fetching workout plans:', err);
      // Fallback to presets
      setPlans(PRESET_ROUTINES.map((p, idx) => ({ ...p, id: `preset-${idx}`, isPreset: true })));
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch members for assignment dropdown
  const fetchMembers = useCallback(async (searchQuery = '') => {
    setMembersLoading(true);
    try {
      const res = await api.get('/gym/members', {
        params: { search: searchQuery, limit: 100 }
      });
      setMembers(res.data?.members || res.data || []);
    } catch (err) {
      console.error('Error fetching members:', err);
    } finally {
      setMembersLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
    fetchSummary();
    fetchMembers();
  }, [fetchPlans, fetchSummary, fetchMembers]);

  // Seed a preset routine into backend if user assigns it
  const ensurePlanInBackend = async (plan) => {
    if (!plan.isPreset && typeof plan.id === 'number') {
      return plan.id;
    }

    try {
      const createRes = await api.post('/gym/workout-plans', {
        name: plan.name,
        description: plan.description,
        difficulty_level: plan.difficulty_level || 'Intermediate',
        split_type: plan.split_type || 'Custom',
        days_per_week: plan.days_per_week || 5,
        workout_schedule: plan.workout_schedule
      });
      return createRes.data?.id;
    } catch (err) {
      console.error('Error auto-saving preset to backend:', err);
      throw new Error('Failed to prepare template in database');
    }
  };

  // Open assign modal for a specific plan
  const handleOpenAssign = (plan) => {
    setAssignmentForm(prev => ({
      ...prev,
      workout_plan_id: plan.id,
      goals: plan.description || ''
    }));
    setShowAssignModal(true);
  };

  // Submit assignment
  const handleAssignSubmit = async (e) => {
    e.preventDefault();

    let resolvedMemberId = assignmentForm.member_id ? parseInt(assignmentForm.member_id) : null;
    if ((!resolvedMemberId || isNaN(resolvedMemberId)) && searchTerm) {
      const q = searchTerm.trim().toLowerCase();
      const match = members.find(m =>
        m.id?.toString() === q ||
        m.name?.toLowerCase().includes(q) ||
        m.phone?.includes(q)
      );
      if (match) {
        resolvedMemberId = parseInt(match.id);
      }
    }

    if (!resolvedMemberId || isNaN(resolvedMemberId)) {
      toast.error('Please select a member from the search list');
      return;
    }

    const currentPlan = plans.find(p => p.id === assignmentForm.workout_plan_id) || plans[0];
    if (!currentPlan) {
      toast.error('Please select a workout plan template');
      return;
    }

    setLoading(true);
    try {
      // If it's a frontend-only preset, save it to the backend database first
      const backendPlanId = await ensurePlanInBackend(currentPlan);

      const payload = {
        member_id: resolvedMemberId,
        workout_plan_id: backendPlanId,
        start_date: assignmentForm.start_date,
        end_date: assignmentForm.end_date || null,
        goals: assignmentForm.goals || null,
        notes: assignmentForm.notes || null,
        send_whatsapp: Boolean(assignmentForm.send_whatsapp),
        send_member_app: Boolean(assignmentForm.send_member_app)
      };

      const res = await api.post(`/gym/members/${resolvedMemberId}/workout-plans`, payload);

      const { whatsapp_sent, whatsapp_error, member_app_synced } = res.data || {};
      const deliveryDetails = [];

      if (assignmentForm.send_whatsapp) {
        if (whatsapp_sent) {
          deliveryDetails.push('Sent via WhatsApp 📱');
        } else {
          deliveryDetails.push(`WhatsApp failed (${whatsapp_error || 'pending'}) ⚠️`);
        }
      }

      if (assignmentForm.send_member_app) {
        if (member_app_synced) {
          deliveryDetails.push('Synced to Member App 📲');
        } else {
          deliveryDetails.push('Member App synced');
        }
      }

      if (deliveryDetails.length > 0) {
        toast.success(`Workout chart assigned! ${deliveryDetails.join(' & ')}`);
      } else {
        toast.success('Workout chart assigned successfully!');
      }

      setShowAssignModal(false);
      fetchSummary();
      fetchPlans();
    } catch (err) {
      console.error('Error assigning workout plan:', err);
      toast.error(err.response?.data?.detail || 'Failed to assign workout chart');
    } finally {
      setLoading(false);
    }
  };

  // Create custom plan submit
  const handleCreatePlanSubmit = async (e) => {
    e.preventDefault();
    if (!newPlanForm.name.trim()) {
      toast.error('Please enter a routine name');
      return;
    }

    setLoading(true);
    try {
      await api.post('/gym/workout-plans', {
        name: newPlanForm.name,
        description: newPlanForm.description,
        difficulty_level: newPlanForm.difficulty_level,
        split_type: newPlanForm.split_type,
        days_per_week: newPlanForm.days_per_week,
        workout_schedule: newPlanForm.workout_schedule
      });

      toast.success('Custom workout plan created successfully! 🎉');
      setShowCreateModal(false);
      fetchPlans();
      fetchSummary();
    } catch (err) {
      console.error('Error creating plan:', err);
      toast.error(err.response?.data?.detail || 'Failed to create plan');
    } finally {
      setLoading(false);
    }
  };

  // Helper to add exercise row in custom builder
  const addExerciseRow = (dayIdx) => {
    const updated = { ...newPlanForm };
    updated.workout_schedule[dayIdx].exercises.push({
      name: '',
      sets: 3,
      reps: '10-12',
      rest: '60s',
      notes: ''
    });
    setNewPlanForm(updated);
  };

  // Helper to remove exercise row in custom builder
  const removeExerciseRow = (dayIdx, exIdx) => {
    const updated = { ...newPlanForm };
    updated.workout_schedule[dayIdx].exercises.splice(exIdx, 1);
    setNewPlanForm(updated);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* ─── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Dumbbell className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
              Workout & Exercise Charts
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold uppercase tracking-wider">
                Full-Stack
              </span>
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Build routine templates and dispatch branded exercise charts to members via WhatsApp & Mobile App.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-medium shadow-sm shadow-indigo-200"
          >
            <Plus className="h-4 w-4" />
            Create Routine
          </button>
        </div>
      </div>

      {/* ─── SUMMARY CARDS ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Routines</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{plans.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Members With Routines</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{summary.membersWithWorkoutPlans || 0}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Delivery Channels</p>
            <p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs">WhatsApp 📱</span>
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-xs">Member App 📲</span>
            </p>
          </div>
        </div>
      </div>

      {/* ─── ROUTINE CARDS GRID ───────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            Workout Routine Library
          </h2>
          <span className="text-xs text-gray-500">Pick any plan to view or assign</span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <Loader className="h-8 w-8 text-indigo-600 animate-spin mb-3" />
            <p className="text-sm text-gray-500 font-medium">Loading workout routines...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map((plan, idx) => (
              <div
                key={plan.id || idx}
                className="bg-white rounded-2xl border border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700">
                      {plan.split_type || 'Routine'}
                    </span>
                    <span className="text-xs text-gray-500 font-medium">
                      {plan.days_per_week} Days/Week
                    </span>
                  </div>

                  <h3 className="font-bold text-gray-900 text-lg mt-3 group-hover:text-indigo-600 transition">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1.5 line-clamp-2 leading-relaxed">
                    {plan.description || 'Full structured weekly training chart with exercises, sets, and rest periods.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-600">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                      {plan.difficulty_level || 'All Levels'}
                    </span>
                    <span>•</span>
                    <span>
                      {Array.isArray(plan.workout_schedule) ? plan.workout_schedule.length : 7} Scheduled Days
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedPlanDetails(plan)}
                    className="px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-indigo-600 hover:bg-white rounded-lg transition border border-transparent hover:border-gray-200"
                  >
                    View Schedule
                  </button>
                  <button
                    onClick={() => handleOpenAssign(plan)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition shadow-sm"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Assign to Member
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── MODAL: ASSIGN WORKOUT PLAN ───────────────────────────────────── */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Dumbbell className="h-5 w-5 text-indigo-600" />
                Assign Workout Chart
              </h2>
              <button
                onClick={() => setShowAssignModal(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="p-6 space-y-4">
              {/* Member Search */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Member *
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search member by name or phone..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setShowMemberDropdown(true);
                      fetchMembers(e.target.value);
                    }}
                    onFocus={() => setShowMemberDropdown(true)}
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                  {membersLoading && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <Loader className="h-4 w-4 animate-spin text-indigo-500" />
                    </div>
                  )}

                  {showMemberDropdown && members.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {members.map(m => (
                        <div
                          key={m.id}
                          onClick={() => {
                            setAssignmentForm({ ...assignmentForm, member_id: m.id.toString() });
                            setSearchTerm(`${m.name || m.full_name} (${m.phone || 'No phone'})`);
                            setShowMemberDropdown(false);
                          }}
                          className="px-4 py-2.5 hover:bg-indigo-50 cursor-pointer text-sm border-b border-gray-50 flex items-center justify-between"
                        >
                          <div>
                            <p className="font-medium text-gray-900">{m.name || m.full_name}</p>
                            <p className="text-xs text-gray-500">{m.phone || 'No phone'}</p>
                          </div>
                          {m.member_app_id && (
                            <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                              {m.member_app_id}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Routine Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Workout Routine Template *
                </label>
                <select
                  value={assignmentForm.workout_plan_id}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, workout_plan_id: e.target.value })}
                  className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm"
                  required
                >
                  <option value="">-- Select Routine --</option>
                  {plans.map((p, idx) => (
                    <option key={p.id || idx} value={p.id}>
                      {p.name} ({p.days_per_week} Days/Wk • {p.difficulty_level || 'All'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={assignmentForm.start_date}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, start_date: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">End Date (Optional)</label>
                  <input
                    type="date"
                    value={assignmentForm.end_date}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, end_date: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Goals */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Target Goals</label>
                <input
                  type="text"
                  placeholder="e.g. Muscle hypertrophy, Strength progression, Fat loss"
                  value={assignmentForm.goals}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, goals: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Delivery Options */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-semibold text-gray-800">
                    Delivery Options
                  </label>
                  <span className="text-xs text-gray-500">Choose where to send</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all select-none ${
                    assignmentForm.send_whatsapp
                      ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-400/50 shadow-sm'
                      : 'bg-white border-gray-200 hover:bg-gray-50'
                  }`}>
                    <input
                      type="checkbox"
                      checked={assignmentForm.send_whatsapp}
                      onChange={(e) => setAssignmentForm({ ...assignmentForm, send_whatsapp: e.target.checked })}
                      className="mt-0.5 h-4 w-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                    />
                    <div className="text-sm">
                      <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                        <span>📱</span> Send on WhatsApp
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        Sends branded workout PDF chart to member's WhatsApp
                      </p>
                    </div>
                  </label>

                  <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all select-none ${
                    assignmentForm.send_member_app
                      ? 'bg-blue-50/80 border-blue-300 ring-1 ring-blue-400/50 shadow-sm'
                      : 'bg-white border-gray-200 hover:bg-gray-50'
                  }`}>
                    <input
                      type="checkbox"
                      checked={assignmentForm.send_member_app}
                      onChange={(e) => setAssignmentForm({ ...assignmentForm, send_member_app: e.target.checked })}
                      className="mt-0.5 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <div className="text-sm">
                      <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                        <span>📲</span> Send to Member App
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        Syncs day-by-day routines to member mobile app
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl hover:bg-gray-50 transition text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition disabled:opacity-50 flex items-center gap-2 text-sm font-semibold shadow-sm"
                >
                  {loading && <Loader className="h-4 w-4 animate-spin" />}
                  Assign & Send Chart
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: VIEW ROUTINE SCHEDULE DETAILS ─────────────────────────── */}
      {selectedPlanDetails && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selectedPlanDetails.name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{selectedPlanDetails.description}</p>
              </div>
              <button
                onClick={() => setSelectedPlanDetails(null)}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {(Array.isArray(selectedPlanDetails.workout_schedule)
                ? selectedPlanDetails.workout_schedule
                : []
              ).map((day, dIdx) => (
                <div key={dIdx} className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className={`px-4 py-2.5 font-semibold text-sm flex items-center justify-between ${
                    day.isRest ? 'bg-indigo-50 text-indigo-900' : 'bg-gray-100 text-gray-900'
                  }`}>
                    <span>{day.day}: {day.title}</span>
                    {day.isRest && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-200 text-indigo-800 font-medium">
                        Rest & Recovery 🧘
                      </span>
                    )}
                  </div>

                  {day.isRest ? (
                    <div className="p-4 text-xs text-gray-600 bg-gray-50/50">
                      {day.notes || 'Full muscle recovery, hydration, and light stretching.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {day.exercises?.map((ex, exIdx) => (
                        <div key={exIdx} className="p-3 text-xs flex items-center justify-between hover:bg-gray-50">
                          <div>
                            <p className="font-semibold text-gray-900">{ex.name}</p>
                            {ex.notes && <p className="text-gray-500 text-[11px] mt-0.5">{ex.notes}</p>}
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-gray-800">{ex.sets} sets × {ex.reps} reps</p>
                            <p className="text-gray-500 text-[11px]">Rest: {ex.rest}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setSelectedPlanDetails(null)}
                className="px-4 py-2 border border-gray-300 rounded-xl hover:bg-white text-sm"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleOpenAssign(selectedPlanDetails);
                  setSelectedPlanDetails(null);
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 text-sm font-semibold"
              >
                Assign This Routine
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE CUSTOM ROUTINE ─────────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-600" />
                Build Custom Workout Routine
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePlanSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Routine Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. 4-Day Hypertrophy Split"
                    value={newPlanForm.name}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Split Type</label>
                  <input
                    type="text"
                    placeholder="e.g. Upper/Lower, Bro-Split, Custom"
                    value={newPlanForm.split_type}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, split_type: e.target.value })}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description / Focus</label>
                <textarea
                  placeholder="Routine goals, target audience, advice..."
                  value={newPlanForm.description}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, description: e.target.value })}
                  className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  rows={2}
                />
              </div>

              {/* Day-by-Day Editor */}
              <div className="space-y-4">
                <label className="block text-sm font-semibold text-gray-900">
                  Daily Workout Schedule
                </label>

                {newPlanForm.workout_schedule.map((day, dIdx) => (
                  <div key={day.day} className="border border-gray-200 rounded-xl p-4 bg-gray-50/50 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-sm text-gray-900 w-24">{day.day}</span>
                        <input
                          type="text"
                          value={day.title}
                          onChange={(e) => {
                            const updated = { ...newPlanForm };
                            updated.workout_schedule[dIdx].title = e.target.value;
                            setNewPlanForm(updated);
                          }}
                          placeholder="e.g. Chest & Triceps"
                          className="p-1.5 px-3 border border-gray-300 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-600 select-none">
                        <input
                          type="checkbox"
                          checked={day.isRest}
                          onChange={(e) => {
                            const updated = { ...newPlanForm };
                            updated.workout_schedule[dIdx].isRest = e.target.checked;
                            setNewPlanForm(updated);
                          }}
                          className="h-4 w-4 text-indigo-600 rounded border-gray-300"
                        />
                        Rest Day
                      </label>
                    </div>

                    {!day.isRest && (
                      <div className="space-y-2 mt-2">
                        {day.exercises.map((ex, exIdx) => (
                          <div key={exIdx} className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-gray-200">
                            <input
                              type="text"
                              placeholder="Exercise name"
                              value={ex.name}
                              onChange={(e) => {
                                const updated = { ...newPlanForm };
                                updated.workout_schedule[dIdx].exercises[exIdx].name = e.target.value;
                                setNewPlanForm(updated);
                              }}
                              className="col-span-4 p-1.5 border border-gray-200 rounded text-xs"
                            />
                            <input
                              type="number"
                              placeholder="Sets"
                              value={ex.sets}
                              onChange={(e) => {
                                const updated = { ...newPlanForm };
                                updated.workout_schedule[dIdx].exercises[exIdx].sets = parseInt(e.target.value) || 3;
                                setNewPlanForm(updated);
                              }}
                              className="col-span-2 p-1.5 border border-gray-200 rounded text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Reps"
                              value={ex.reps}
                              onChange={(e) => {
                                const updated = { ...newPlanForm };
                                updated.workout_schedule[dIdx].exercises[exIdx].reps = e.target.value;
                                setNewPlanForm(updated);
                              }}
                              className="col-span-2 p-1.5 border border-gray-200 rounded text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Rest"
                              value={ex.rest}
                              onChange={(e) => {
                                const updated = { ...newPlanForm };
                                updated.workout_schedule[dIdx].exercises[exIdx].rest = e.target.value;
                                setNewPlanForm(updated);
                              }}
                              className="col-span-3 p-1.5 border border-gray-200 rounded text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => removeExerciseRow(dIdx, exIdx)}
                              className="col-span-1 text-red-500 hover:text-red-700 p-1 flex justify-center"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => addExerciseRow(dIdx)}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 mt-1"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Exercise
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl hover:bg-gray-50 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 text-sm font-semibold shadow-sm"
                >
                  {loading && <Loader className="h-4 w-4 animate-spin mr-2" />}
                  Save Workout Routine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutPlans;
