import React, { useEffect, useState } from 'react';
import { db } from './firebase';
import {
  collection, addDoc, getDocs,
  updateDoc, deleteDoc, doc, query, orderBy
} from 'firebase/firestore';
import './App.css';

const COLORS = ['#00c4ff','#00e5a0','#ffb347','#ff4d6d','#a78bfa','#f97316','#06b6d4','#84cc16'];

function getInitials(n) { return n.split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2); }
function getColor(n) { let h = 0; for (let c of n) h = c.charCodeAt(0) + h * 31; return COLORS[Math.abs(h) % COLORS.length]; }
function calcNextService(d) { let dt = new Date(d); dt.setMonth(dt.getMonth() + 1); return dt.toISOString().split('T')[0]; }
function isOverdue(d) { return d && new Date(d) < new Date(); }
function isDueThisWeek(d) { if (!d) return false; let now = new Date(), end = new Date(); end.setDate(end.getDate() + 7); let dt = new Date(d); return dt >= now && dt <= end; }
function daysFromNow(d) { return Math.ceil((new Date(d) - new Date()) / (1000 * 60 * 60 * 24)); }
function fmtDate(d) { if (!d) return '—'; return new Date(d).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }); }

const emptyForm = { name:'', phone:'', address:'', city:'', roType:'', serviceType:'', lastService:'', nextService:'', payment:'', lastActivity:'', pending:false };

export default function App() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState('dashboard');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);

  // Fetch from Firestore
  const fetchClients = async () => {
    try {
      const q = query(collection(db, 'clients'), orderBy('name'));
      const snap = await getDocs(q);
      setClients(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      showToast('Error loading clients', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchClients(); }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setModal(true); };
  const openEdit = (c) => { setForm({ ...c }); setEditId(c.id); setModal(true); };
  const closeModal = () => { setModal(false); setForm(emptyForm); setEditId(null); };

  const handleLastService = (val) => {
    setForm(f => ({ ...f, lastService: val, nextService: val ? calcNextService(val) : '' }));
  };

  const saveClient = async () => {
    if (!form.name.trim()) { showToast('Client name zaroor likho', 'error'); return; }
    if (!form.phone.trim()) { showToast('Phone number zaroor likho', 'error'); return; }
    setSaving(true);
    try {
      const data = { ...form, updatedAt: new Date().toISOString() };
      if (editId) {
        await updateDoc(doc(db, 'clients', editId), data);
        showToast('Client update ho gaya!');
      } else {
        await addDoc(collection(db, 'clients'), { ...data, createdAt: new Date().toISOString() });
        showToast('Client add ho gaya!');
      }
      closeModal();
      fetchClients();
    } catch (e) {
      showToast('Error: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const markPaid = async (id, name) => {
    try {
      await updateDoc(doc(db, 'clients', id), { pending: false });
      showToast(`${name} paid mark ho gaya!`);
      fetchClients();
    } catch (e) { showToast('Error', 'error'); }
  };

  const deleteClient = async (id, name) => {
    if (!window.confirm(`${name} ko delete karna chahte ho?`)) return;
    try {
      await deleteDoc(doc(db, 'clients', id));
      showToast('Client delete ho gaya', 'error');
      fetchClients();
    } catch (e) { showToast('Error', 'error'); }
  };

  // Filtered list
  const filtered = clients.filter(c => {
    const s = search.toLowerCase();
    const matchSearch = !s || c.name?.toLowerCase().includes(s) || c.phone?.includes(s) || c.city?.toLowerCase().includes(s);
    const matchFilter = filter === 'all' || (filter === 'pending' && c.pending) || (filter === 'overdue' && isOverdue(c.nextService)) || (filter === 'upcoming' && isDueThisWeek(c.nextService));
    return matchSearch && matchFilter;
  });

  const stats = {
    total: clients.length,
    upcoming: clients.filter(c => isDueThisWeek(c.nextService)).length,
    pending: clients.filter(c => c.pending).length,
    overdue: clients.filter(c => isOverdue(c.nextService)).length,
  };

  const navItems = [
    { id: 'dashboard', icon: '⊞', label: 'Dashboard' },
    { id: 'clients', icon: '👥', label: 'Clients', badge: stats.total },
    { id: 'reminders', icon: '🔔', label: 'Reminders', badge: stats.upcoming + stats.overdue },
    { id: 'pending', icon: '💳', label: 'Pending', badge: stats.pending },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0f1e', color: '#e8f0fe', fontFamily: "'DM Sans', sans-serif" }}>

      {/* SIDEBAR */}
      <div style={{ width: 240, background: '#111827', borderRight: '1px solid #2a3a58', display: 'flex', flexDirection: 'column', position: 'fixed', top: 0, bottom: 0 }}>
        <div style={{ padding: '24px 20px', borderBottom: '1px solid #2a3a58' }}>
          <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#00c4ff,#0088ff)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, marginBottom: 10 }}>💧</div>
          <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif' }}>AQUA CRM</div>
          <div style={{ fontSize: 11, color: '#5a7099', marginTop: 2 }}>Service Management</div>
        </div>
        <nav style={{ flex: 1, padding: '16px 12px' }}>
          {navItems.map(item => (
            <div key={item.id} onClick={() => setPage(item.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 8, cursor: 'pointer', fontSize: 13.5, color: page === item.id ? '#00c4ff' : '#8fa3c8', background: page === item.id ? 'rgba(0,196,255,.12)' : 'transparent', border: page === item.id ? '1px solid rgba(0,196,255,.2)' : '1px solid transparent', marginBottom: 2, transition: '.15s' }}>
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge > 0 && <span style={{ background: '#ff4d6d', color: '#fff', fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 20 }}>{item.badge}</span>}
            </div>
          ))}
        </nav>
        <div style={{ padding: 16, borderTop: '1px solid #2a3a58' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: '#1a2236', borderRadius: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#00c4ff,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600 }}>AQ</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>AQUA Admin</div>
              <div style={{ fontSize: 11, color: '#5a7099' }}>Manager</div>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ marginLeft: 240, flex: 1 }}>
        {/* TOPBAR */}
        <div style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(10,15,30,.95)', borderBottom: '1px solid #2a3a58', padding: '0 28px', height: 60, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: 1, fontSize: 16, fontWeight: 600, fontFamily: 'Space Grotesk, sans-serif' }}>
            {{ dashboard: 'Dashboard', clients: 'All Clients', reminders: 'Reminders', pending: 'Pending Payments' }[page]}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#1a2236', border: '1px solid #2a3a58', borderRadius: 8, padding: '7px 12px', width: 220 }}>
            <span style={{ color: '#5a7099' }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search clients..." style={{ background: 'none', border: 'none', outline: 'none', color: '#e8f0fe', fontSize: 13, width: '100%', fontFamily: 'DM Sans, sans-serif' }} />
          </div>
          <button onClick={openAdd} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 8, background: '#00c4ff', color: '#0a0f1e', border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            + Add Client
          </button>
        </div>

        <div style={{ padding: 28 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 80, color: '#5a7099' }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>💧</div>
              <div>Firebase say data load ho raha hai...</div>
            </div>
          ) : (
            <>
              {/* DASHBOARD */}
              {page === 'dashboard' && <Dashboard stats={stats} clients={clients} setPage={setPage} openEdit={openEdit} markPaid={markPaid} deleteClient={deleteClient} />}
              {/* CLIENTS */}
              {page === 'clients' && <ClientsPage clients={filtered} filter={filter} setFilter={setFilter} openEdit={openEdit} markPaid={markPaid} deleteClient={deleteClient} />}
              {/* REMINDERS */}
              {page === 'reminders' && <RemindersPage clients={clients} />}
              {/* PENDING */}
              {page === 'pending' && <PendingPage clients={clients} markPaid={markPaid} />}
            </>
          )}
        </div>
      </div>

      {/* MODAL */}
      {modal && (
        <div onClick={e => e.target === e.currentTarget && closeModal()} style={{ position: 'fixed', inset: 0, background: 'rgba(5,8,18,.85)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#111827', border: '1px solid #3a4f70', borderRadius: 18, width: 600, maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ padding: '22px 24px 18px', borderBottom: '1px solid #2a3a58', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 16, fontWeight: 600, fontFamily: 'Space Grotesk, sans-serif' }}>{editId ? 'Edit Client' : 'Add New Client'}</div>
              <button onClick={closeModal} style={{ background: '#1a2236', border: 'none', color: '#8fa3c8', width: 30, height: 30, borderRadius: 7, cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>
            <div style={{ padding: '22px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <FormField label="Client Name *" value={form.name} onChange={v => setForm(f => ({...f, name: v}))} placeholder="e.g. Ahmad Khan" />
                <FormField label="Phone Number *" value={form.phone} onChange={v => setForm(f => ({...f, phone: v}))} placeholder="+92 300 0000000" type="tel" />
                <div style={{ gridColumn: '1/-1' }}>
                  <FormField label="Address" value={form.address} onChange={v => setForm(f => ({...f, address: v}))} placeholder="Street / Area" />
                </div>
                <FormField label="City" value={form.city} onChange={v => setForm(f => ({...f, city: v}))} placeholder="e.g. Rahim Yar Khan" />
                <FormField label="R.O Type" value={form.roType} onChange={v => setForm(f => ({...f, roType: v}))} placeholder="e.g. 50 GPD" />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#8fa3c8', marginBottom: 6 }}>Service Type</div>
                  <select value={form.serviceType} onChange={e => setForm(f => ({...f, serviceType: e.target.value}))} style={{ background: '#1a2236', border: '1px solid #2a3a58', borderRadius: 8, padding: '9px 12px', color: '#e8f0fe', fontSize: 13.5, width: '100%', outline: 'none' }}>
                    <option value="">Select...</option>
                    {['PPF','CTO','JAC','Membrane','Pump','Full Service'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <FormField label="Last Service Date" value={form.lastService} onChange={handleLastService} type="date" />
                <div>
                  <FormField label="Next Service (auto: +1 month)" value={form.nextService} onChange={v => setForm(f => ({...f, nextService: v}))} type="date" />
                </div>
                <FormField label="Payment Amount (PKR)" value={form.payment} onChange={v => setForm(f => ({...f, payment: v}))} placeholder="e.g. 2500" type="number" />
                <FormField label="Last Activity" value={form.lastActivity} onChange={v => setForm(f => ({...f, lastActivity: v}))} placeholder="e.g. Filter changed" />
                <div style={{ gridColumn: '1/-1' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#1a2236', border: '1px solid #2a3a58', borderRadius: 8, padding: '10px 14px' }}>
                    <span style={{ fontSize: 13, color: '#8fa3c8' }}>⚠️ Pending Payment</span>
                    <div onClick={() => setForm(f => ({...f, pending: !f.pending}))} style={{ width: 40, height: 22, background: form.pending ? '#ff4d6d' : '#2a3a58', borderRadius: 20, position: 'relative', cursor: 'pointer', transition: '.2s' }}>
                      <div style={{ position: 'absolute', top: 3, left: form.pending ? 21 : 3, width: 16, height: 16, background: '#fff', borderRadius: '50%', transition: '.2s' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div style={{ padding: '18px 24px', borderTop: '1px solid #2a3a58', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={closeModal} style={{ padding: '8px 16px', borderRadius: 8, background: 'transparent', border: '1px solid #2a3a58', color: '#8fa3c8', cursor: 'pointer', fontSize: 13 }}>Cancel</button>
              <button onClick={saveClient} disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, background: '#00c4ff', color: '#0a0f1e', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: 13, opacity: saving ? .7 : 1 }}>
                {saving ? 'Saving...' : (editId ? '✓ Update Client' : '✓ Save Client')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: '#1e2a42', border: '1px solid #3a4f70', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, zIndex: 300 }}>
          <span style={{ color: toast.type === 'error' ? '#ff4d6d' : '#00e5a0', fontSize: 18 }}>{toast.type === 'error' ? '✕' : '✓'}</span>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function FormField({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 500, color: '#8fa3c8', marginBottom: 6 }}>{label}</div>
      <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ background: '#1a2236', border: '1px solid #2a3a58', borderRadius: 8, padding: '9px 12px', color: '#e8f0fe', fontSize: 13.5, width: '100%', outline: 'none', fontFamily: 'DM Sans, sans-serif' }} />
    </div>
  );
}

function ClientAvatar({ name }) {
  return (
    <div style={{ width: 33, height: 33, borderRadius: '50%', background: getColor(name) + '22', color: getColor(name), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
      {getInitials(name)}
    </div>
  );
}

function StatusBadge({ client }) {
  if (isOverdue(client.nextService)) return <span style={{ background: 'rgba(255,77,109,.15)', color: '#ff4d6d', padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>⏰ Overdue</span>;
  if (isDueThisWeek(client.nextService)) return <span style={{ background: 'rgba(255,179,71,.12)', color: '#ffb347', padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>🕐 Due Soon</span>;
  return <span style={{ background: 'rgba(0,229,160,.12)', color: '#00e5a0', padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>✓ Active</span>;
}

function ActionBtns({ client, openEdit, markPaid, deleteClient }) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <Btn onClick={() => openEdit(client)} title="Edit">✏️</Btn>
      {client.pending && <Btn onClick={() => markPaid(client.id, client.name)} title="Mark Paid" color="#00e5a0">✓</Btn>}
      <Btn onClick={() => deleteClient(client.id, client.name)} title="Delete" color="#ff4d6d">🗑</Btn>
    </div>
  );
}

function Btn({ onClick, children, title, color }) {
  return (
    <button onClick={onClick} title={title} style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${color ? color + '44' : '#2a3a58'}`, background: 'transparent', color: color || '#8fa3c8', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </button>
  );
}

function Dashboard({ stats, clients, setPage, openEdit, markPaid, deleteClient }) {
  const statCards = [
    { label: 'Total Clients', value: stats.total, color: '#00c4ff', icon: '👥' },
    { label: 'Due This Week', value: stats.upcoming, color: '#00e5a0', icon: '📅' },
    { label: 'Pending Payments', value: stats.pending, color: '#ff4d6d', icon: '💳' },
    { label: 'Overdue Services', value: stats.overdue, color: '#ffb347', icon: '⏰' },
  ];
  const recent = [...clients].sort((a, b) => new Date(a.nextService) - new Date(b.nextService)).slice(0, 5);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {statCards.map(s => (
          <div key={s.label} style={{ background: '#161f33', border: '1px solid #2a3a58', borderRadius: 14, padding: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: s.color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, marginBottom: 14 }}>{s.icon}</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', marginBottom: 4 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: '#5a7099' }}>{s.label}</div>
          </div>
        ))}
      </div>
      <ClientTable clients={recent} cols="dash" openEdit={openEdit} markPaid={markPaid} deleteClient={deleteClient} title="Recent Clients" onViewAll={() => setPage('clients')} />
    </>
  );
}

function ClientsPage({ clients, filter, setFilter, openEdit, markPaid, deleteClient }) {
  const filters = [['all','All'],['pending','Pending'],['overdue','Overdue'],['upcoming','Due This Week']];
  return (
    <div style={{ background: '#161f33', border: '1px solid #2a3a58', borderRadius: 14, overflow: 'hidden' }}>
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #2a3a58', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        {filters.map(([f, label]) => (
          <span key={f} onClick={() => setFilter(f)} style={{ padding: '5px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer', border: `1px solid ${filter === f ? '#00c4ff' : '#2a3a58'}`, color: filter === f ? '#00c4ff' : '#8fa3c8', background: filter === f ? 'rgba(0,196,255,.1)' : 'transparent' }}>{label}</span>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#5a7099' }}>{clients.length} clients</span>
      </div>
      <ClientTable clients={clients} cols="full" openEdit={openEdit} markPaid={markPaid} deleteClient={deleteClient} />
    </div>
  );
}

function ClientTable({ clients, cols, openEdit, markPaid, deleteClient, title, onViewAll }) {
  const th = { padding: '12px 16px', fontSize: 11, fontWeight: 600, color: '#5a7099', textTransform: 'uppercase', letterSpacing: .8, textAlign: 'left', background: '#111827' };
  const td = { padding: '13px 16px', fontSize: 13.5, borderBottom: '1px solid rgba(42,58,88,.5)' };
  return (
    <div style={title ? { background: '#161f33', border: '1px solid #2a3a58', borderRadius: 14, overflow: 'hidden' } : {}}>
      {title && (
        <div style={{ padding: '16px 18px', borderBottom: '1px solid #2a3a58', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Space Grotesk, sans-serif' }}>{title}</div>
          {onViewAll && <button onClick={onViewAll} style={{ padding: '6px 12px', borderRadius: 8, background: 'transparent', border: '1px solid #2a3a58', color: '#8fa3c8', cursor: 'pointer', fontSize: 12 }}>View All</button>}
        </div>
      )}
      {clients.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 50, color: '#5a7099' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
          <div>Koi client nahi mila</div>
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Client</th>
              {cols === 'full' && <th style={th}>City</th>}
              <th style={th}>R.O Type</th>
              <th style={th}>Service</th>
              <th style={th}>Next Service</th>
              <th style={th}>Payment</th>
              <th style={th}>Status</th>
              <th style={th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id} style={{ background: isOverdue(c.nextService) ? 'rgba(255,77,109,.04)' : 'transparent' }}>
                <td style={td}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ClientAvatar name={c.name || '?'} />
                    <div>
                      <div style={{ fontWeight: 500 }}>{c.name}</div>
                      <div style={{ fontSize: 11.5, color: '#5a7099' }}>{c.phone}</div>
                    </div>
                  </div>
                </td>
                {cols === 'full' && <td style={{ ...td, color: '#8fa3c8', fontSize: 12.5 }}>{c.city || '—'}</td>}
                <td style={{ ...td, color: '#8fa3c8', fontSize: 12.5 }}>{c.roType || '—'}</td>
                <td style={td}><span style={{ background: 'rgba(0,136,255,.12)', color: '#4db8ff', padding: '3px 9px', borderRadius: 20, fontSize: 11 }}>{c.serviceType || '—'}</span></td>
                <td style={td}><span style={{ color: isOverdue(c.nextService) ? '#ff4d6d' : isDueThisWeek(c.nextService) ? '#ffb347' : '#e8f0fe', fontWeight: 500, fontSize: 13 }}>{fmtDate(c.nextService)}</span></td>
                <td style={td}><span style={{ fontWeight: 500 }}>PKR {Number(c.payment || 0).toLocaleString()}</span></td>
                <td style={td}><StatusBadge client={c} /></td>
                <td style={td}><ActionBtns client={c} openEdit={openEdit} markPaid={markPaid} deleteClient={deleteClient} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function RemindersPage({ clients }) {
  const sections = [
    { title: 'Overdue Services', icon: '⏰', color: '#ff4d6d', list: clients.filter(c => isOverdue(c.nextService)), dayFn: c => `${Math.abs(daysFromNow(c.nextService))}d overdue` },
    { title: 'Due This Week', icon: '🕐', color: '#ffb347', list: clients.filter(c => isDueThisWeek(c.nextService)), dayFn: c => `${daysFromNow(c.nextService)}d baad` },
    { title: 'Pending Payments', icon: '💳', color: '#ff4d6d', list: clients.filter(c => c.pending), dayFn: c => `PKR ${Number(c.payment || 0).toLocaleString()}` },
    { title: 'Upcoming (30 days)', icon: '📅', color: '#00c4ff', list: clients.filter(c => { let d = daysFromNow(c.nextService); return d >= 0 && d <= 30; }), dayFn: c => `${daysFromNow(c.nextService)}d baad` },
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      {sections.map(s => (
        <div key={s.title} style={{ background: '#161f33', border: '1px solid #2a3a58', borderRadius: 14, padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: s.color + '20', color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{s.title}</div>
              <div style={{ fontSize: 12, color: '#5a7099' }}>{s.list.length} client{s.list.length !== 1 ? 's' : ''}</div>
            </div>
          </div>
          {s.list.length === 0 ? <div style={{ textAlign: 'center', padding: 20, color: '#5a7099', fontSize: 13 }}>✓ Sab theek hai</div> :
            s.list.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: '1px solid rgba(42,58,88,.5)' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                  <div style={{ fontSize: 11.5, color: '#5a7099' }}>{c.phone} · {c.city || '—'}</div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: s.color, whiteSpace: 'nowrap' }}>{s.dayFn(c)}</div>
              </div>
            ))
          }
        </div>
      ))}
    </div>
  );
}

function PendingPage({ clients, markPaid }) {
  const list = clients.filter(c => c.pending);
  const th = { padding: '12px 16px', fontSize: 11, fontWeight: 600, color: '#5a7099', textTransform: 'uppercase', letterSpacing: .8, textAlign: 'left', background: '#111827' };
  const td = { padding: '13px 16px', fontSize: 13.5, borderBottom: '1px solid rgba(42,58,88,.5)' };
  return (
    <div style={{ background: '#161f33', border: '1px solid #2a3a58', borderRadius: 14, overflow: 'hidden' }}>
      <div style={{ padding: '16px 18px', borderBottom: '1px solid #2a3a58' }}>
        <div style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Space Grotesk, sans-serif' }}>Pending Payments</div>
      </div>
      {list.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 50, color: '#5a7099' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
          <div>Koi pending payment nahi! Sab clear hai.</div>
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            <th style={th}>Client</th><th style={th}>City</th><th style={th}>R.O Type</th>
            <th style={th}>Amount</th><th style={th}>Last Activity</th><th style={th}>Action</th>
          </tr></thead>
          <tbody>
            {list.map(c => (
              <tr key={c.id}>
                <td style={td}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ClientAvatar name={c.name || '?'} />
                    <div><div style={{ fontWeight: 500 }}>{c.name}</div><div style={{ fontSize: 11.5, color: '#5a7099' }}>{c.phone}</div></div>
                  </div>
                </td>
                <td style={{ ...td, color: '#8fa3c8', fontSize: 13 }}>{c.city || '—'}</td>
                <td style={{ ...td, color: '#8fa3c8', fontSize: 13 }}>{c.roType || '—'}</td>
                <td style={td}><span style={{ fontSize: 15, fontWeight: 600, color: '#ff4d6d' }}>PKR {Number(c.payment || 0).toLocaleString()}</span></td>
                <td style={{ ...td, color: '#8fa3c8', fontSize: 13 }}>{c.lastActivity || '—'}</td>
                <td style={td}>
                  <button onClick={() => markPaid(c.id, c.name)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: 'rgba(0,229,160,.12)', color: '#00e5a0', border: '1px solid rgba(0,229,160,.2)', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
                    ✓ Mark Paid
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
