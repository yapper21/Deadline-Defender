"use client";

import { useState, useEffect } from "react";
import Head from "next/head";

type Task = {
  id: string;
  title: string;
  description: string;
  deadline: string;
  status: string;
  penaltyType: string;
};

type User = {
  id: string;
  name: string;
  points: number;
};

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [penaltyType, setPenaltyType] = useState("POINTS_DEDUCTION");
  const [userId] = useState("user-1"); // Hardcoded for demo

  useEffect(() => {
    // In a real app, you'd fetch the logged-in user
    setUser({ id: "user-1", name: "Procrastinator101", points: 100 });
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      const data = await res.json();
      if (Array.isArray(data)) setTasks(data);
    } catch (error) {
      console.error("Failed to fetch tasks", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, deadline, penaltyType, userId }),
      });
      if (res.ok) {
        setTitle("");
        setDescription("");
        setDeadline("");
        fetchTasks();
      }
    } catch (error) {
      console.error("Failed to create task", error);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      const res = await fetch("/api/tasks/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      if (res.ok) {
        fetchTasks();
        if (user) setUser({ ...user, points: user.points + 10 });
      }
    } catch (error) {
      console.error("Failed to complete task", error);
    }
  };

  const triggerCron = async () => {
    try {
      const res = await fetch("/api/cron/check-deadlines");
      const data = await res.json();
      console.log("Cron Result:", data);
      alert(data.message || \`Cron executed. Processed \${data.processed || 0} tasks.\`);
      fetchTasks();
      // Need to re-fetch user points in a real app
    } catch (error) {
      console.error("Cron failed", error);
    }
  };

  return (
    <>
      <Head>
        <title>Deadline Defender</title>
        <meta name="description" content="A task manager with a twist. Fake stress, real consequences." />
      </Head>
      
      <header>
        <div className="logo">
          <span className="neon-text">⚠️</span> Deadline Defender
        </div>
        <div>
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span>Hello, {user.name}</span>
              <div className="badge badge-completed" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
                <span className="points-display" style={{ fontSize: '1.2rem', color: 'inherit', textShadow: 'none' }}>{user.points}</span> pts
              </div>
            </div>
          )}
        </div>
      </header>

      <main>
        <div className="grid" style={{ marginBottom: '2rem', gridTemplateColumns: '1fr 2fr' }}>
          
          {/* CREATE TASK SECTION */}
          <section className="glass-card">
            <h2>Add New Task</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Create a task, set a deadline, and choose your consequence if you fail.
            </p>
            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label className="form-label">Task Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  required 
                  placeholder="e.g., Finish Q3 Report"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={description} 
                  onChange={e => setDescription(e.target.value)} 
                  placeholder="Detailed breakdown..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input 
                  type="datetime-local" 
                  className="form-input" 
                  value={deadline} 
                  onChange={e => setDeadline(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Consequence if Missed</label>
                <select 
                  className="form-select" 
                  value={penaltyType} 
                  onChange={e => setPenaltyType(e.target.value)}
                >
                  <option value="POINTS_DEDUCTION">-20 Points Deduction</option>
                  <option value="TWITTER_SHAME">Public Shame Tweet</option>
                </select>
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Lock It In</button>
            </form>
          </section>

          {/* ACTIVE TASKS SECTION */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2>Your Targets</h2>
              <button onClick={triggerCron} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}>
                🔄 Simulate Cron Tick
              </button>
            </div>
            
            {loading ? (
              <p>Loading tasks...</p>
            ) : tasks.length === 0 ? (
              <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
                <h3 style={{ color: 'var(--text-secondary)' }}>You have no active targets.</h3>
                <p>Are you procrastinating on adding tasks?</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {tasks.map(task => {
                  const isPending = task.status === 'pending';
                  const isFailed = task.status === 'failed';
                  const isCompleted = task.status === 'completed';
                  const deadlineDate = new Date(task.deadline);
                  const isUrgent = isPending && (deadlineDate.getTime() - new Date().getTime() < 3600000); // less than 1 hour
                  
                  return (
                    <div key={task.id} className={\`glass-card \${isUrgent ? 'urgent' : ''}\`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                          <h3 style={{ margin: 0, color: isFailed ? 'var(--text-secondary)' : isCompleted ? 'var(--success)' : 'inherit', textDecoration: isFailed || isCompleted ? 'line-through' : 'none' }}>
                            {task.title}
                          </h3>
                          <span className={\`badge badge-\${task.status}\`}>{task.status}</span>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{task.description}</p>
                        <div className="task-meta">
                          <span>⏱️ Deadline: {deadlineDate.toLocaleString()}</span>
                          <span>⚠️ Penalty: {task.penaltyType === 'POINTS_DEDUCTION' ? '-20 Points' : 'Twitter Shame'}</span>
                        </div>
                      </div>
                      
                      {isPending && (
                        <button onClick={() => handleCompleteTask(task.id)} className="btn-secondary" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>
                          ✓ Done
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          
        </div>
      </main>
    </>
  );
}
