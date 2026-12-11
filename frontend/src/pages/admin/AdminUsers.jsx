import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  GraduationCap,
  Hash,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, initials } from '../../utils/format';

const ROLE_TABS = [
  { key: 'all', label: 'Everyone' },
  { key: 'user', label: 'Customers' },
  { key: 'admin', label: 'Admins' },
];

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/users', { params: { role: 'all' } });
      setUsers(data.users);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const next = { all: users.length, user: 0, admin: 0, active: 0, inactive: 0 };
    users.forEach((user) => {
      next[user.role] = (next[user.role] || 0) + 1;
      if (user.isActive === false) next.inactive += 1;
      else next.active += 1;
    });
    return next;
  }, [users]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = role === 'all' || user.role === role;
      const matchesQuery =
        !term ||
        [user.name, user.email, user.phone, user.college, user.usn]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      return matchesRole && matchesQuery;
    });
  }, [users, role, query]);

  const patchUser = async (target, payload) => {
    setBusyId(target._id);
    try {
      const { data } = await api.patch(`/admin/users/${target._id}`, payload);
      setUsers((current) =>
        current.map((item) =>
          item._id === target._id ? { ...item, ...data.user, bookingCount: item.bookingCount } : item
        )
      );
      success(data.message || 'User updated.');
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const handleRoleChange = (target, nextRole) => {
    if (nextRole === target.role) return;
    patchUser(target, { role: nextRole });
  };

  const handleToggleActive = (target) => {
    patchUser(target, { isActive: target.isActive === false });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/admin/users/${deleteTarget._id}`);
      setUsers((current) => current.filter((user) => user._id !== deleteTarget._id));
      success(data.message || 'User deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="admin-date">Accounts</span>
          <h1>Users</h1>
          <p>Manage customer accounts, admin access and account status.</p>
        </div>
        <div className="admin-page-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={load} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      <div className="admin-summary-row">
        <span>
          <UsersRound size={16} /> {counts.all} accounts
        </span>
        <span>
          <span className="legend-dot available" /> {counts.active} active
        </span>
        <span>
          <span className="legend-dot unavailable" /> {counts.inactive} deactivated
        </span>
        <span>
          <ShieldCheck size={16} /> {counts.admin} admin
        </span>
      </div>

      <section className="admin-card">
        <div className="admin-toolbar admin-toolbar-wrap">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search users"
              placeholder="Search name, email, phone or USN..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="admin-tab-group" role="tablist" aria-label="Filter users by role">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={role === tab.key}
                className={`admin-tab ${role === tab.key ? 'active' : ''}`}
                onClick={() => setRole(tab.key)}
              >
                {tab.label}
                <span>{counts[tab.key] || 0}</span>
              </button>
            ))}
          </div>
          <span className="admin-toolbar-count">{filtered.length} shown</span>
        </div>

        {error ? (
          <div className="admin-error inline">
            <p>{error}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={load}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="admin-loading">
            <Loader2 className="spin" size={24} />
            <p>Loading accounts...</p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No users found"
            text="Try a different role filter or clear the search."
            actionLabel="Clear filters"
            onAction={() => {
              setRole('all');
              setQuery('');
            }}
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table user-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Student details</th>
                  <th>Bookings</th>
                  <th>Joined</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const isSelf = user._id === currentUser?.id || user._id === currentUser?._id;
                  const inactive = user.isActive === false;
                  const busy = busyId === user._id;
                  return (
                    <tr key={user._id} className={inactive ? 'row-muted' : ''}>
                      <td>
                        <div className="table-user">
                          <span className={`avatar avatar-sm ${user.role === 'admin' ? 'avatar-admin' : ''}`}>
                            {initials(user.name)}
                          </span>
                          <div>
                            <strong>
                              {user.name}
                              {isSelf ? <span className="you-tag">You</span> : null}
                            </strong>
                            <span className="cell-sub">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="cell-strong">
                          <Phone size={13} /> {user.phone || '—'}
                        </span>
                        <span className="cell-sub">
                          <Mail size={13} /> {user.email}
                        </span>
                      </td>
                      <td>
                        <span className="cell-strong">
                          <GraduationCap size={13} /> {user.college || '—'}
                        </span>
                        <span className="cell-sub">
                          <Hash size={13} /> {user.usn || '—'}
                        </span>
                      </td>
                      <td>
                        <strong>{user.bookingCount}</strong>
                        <span className="cell-sub">
                          {user.bookingCount === 1 ? 'booking' : 'bookings'}
                        </span>
                      </td>
                      <td>
                        <span className="cell-strong">
                          {formatDate(user.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </td>
                      <td>
                        <div className="inline-select">
                          <select
                            aria-label={`Change role for ${user.name}`}
                            value={user.role}
                            disabled={busy || isSelf}
                            onChange={(event) => handleRoleChange(user, event.target.value)}
                          >
                            <option value="user">Customer</option>
                            <option value="admin">Admin</option>
                          </select>
                          <ChevronDown size={14} />
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`availability-toggle ${inactive ? 'off' : 'on'}`}
                          onClick={() => handleToggleActive(user)}
                          disabled={busy || isSelf}
                          title={isSelf ? 'You cannot change your own account status' : ''}
                        >
                          {busy ? <Loader2 size={14} className="spin" /> : <span className="dot" />}
                          {inactive ? 'Deactivated' : 'Active'}
                        </button>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="table-action danger"
                            onClick={() => setDeleteTarget(user)}
                            disabled={isSelf}
                            aria-label={`Delete ${user.name}`}
                            title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        title="Delete this account?"
        subtitle={deleteTarget ? `${deleteTarget.name} · ${deleteTarget.email}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep account
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 size={17} className="spin" /> Deleting...
                </>
              ) : (
                'Delete account'
              )}
            </button>
          </>
        }
      >
        <div className="notice notice-warning">
          <AlertCircle size={17} />
          <p>
            Accounts with booking history are protected so rental records stay intact. Deactivate
            those accounts instead — they keep their history but can no longer sign in.
          </p>
        </div>
        {deleteTarget ? (
          <div className="delete-user-preview">
            <span className="avatar">{initials(deleteTarget.name)}</span>
            <div>
              <strong>{deleteTarget.name}</strong>
              <span>
                {deleteTarget.bookingCount} {deleteTarget.bookingCount === 1 ? 'booking' : 'bookings'} ·{' '}
                {deleteTarget.role === 'admin' ? 'Admin' : 'Customer'}
              </span>
            </div>
            <UserRound size={18} className="cell-muted" />
          </div>
        ) : null}
        <p className="modal-text">
          Deletion is permanent. If this customer has never booked, this removes their account
          entirely; otherwise the request will be blocked.
        </p>
      </Modal>
    </div>
  );
};

export default AdminUsers;
