import React, { useMemo, useState } from 'react';
import {
  Shield,
  Plus,
  X,
  Edit2,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  Check,
  Search,
  Lock
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { User, ModuleKey, StaffDepartment, UserRole } from '../../types';
import {
  generateStrongPassword,
  normalizeUsername,
  validatePasswordStrength,
  validateUsername
} from '../../utils/passwordCrypto';
import { getStaffRoleDisplayLabel } from '../../utils/tableAllocation';

const DEFAULT_MODULES_BY_DEPARTMENT: Record<StaffDepartment, ModuleKey[]> = {
  check_in: ['dashboard', 'reservations'],
  table_allocation: ['dashboard', 'reservations', 'table_management'],
  guest_support: ['dashboard', 'reservations', 'table_management', 'whatsapp_crm'],
  reservations: ['dashboard', 'reservations', 'table_management', 'ota_channels', 'whatsapp_crm'],
  inventory: ['dashboard', 'inventory'],
  hospitality: ['dashboard', 'holiday_homes'],
  tours: ['dashboard', 'categories_products', 'packages_pricing'],
  finance: ['dashboard', 'accounts_finance', 'revenue_analytics', 'reservations'],
  all: ['dashboard', 'reservations', 'table_management', 'whatsapp_crm', 'inventory', 'holiday_homes']
};

type RoleFilter = 'all' | 'staff' | 'b2b_partner' | 'other';

export const UserManagementView: React.FC = () => {
  const { users, addUser, updateUser, updateUserCredentials, toggleUserStatus, currentUser } =
    useCeleste();
  const { notifySuccess, notifyInfo, notifyError } = useNotification();

  const isSuperAdmin = currentUser?.role === 'super_admin';

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [credentialTargetUser, setCredentialTargetUser] = useState<User | null>(null);

  // Add / Edit Profile & Access Form State
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(false);
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('staff');
  const [formDepartment, setFormDepartment] = useState<StaffDepartment>('reservations');
  const [formActive, setFormActive] = useState(true);
  const [formSelectedModules, setFormSelectedModules] = useState<ModuleKey[]>([
    'dashboard',
    'reservations'
  ]);
  const [formPassword, setFormPassword] = useState('');
  const [formConfirmPassword, setFormConfirmPassword] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingForm, setIsSavingForm] = useState(false);

  // Dedicated Credentials Modal State
  const [credUsername, setCredUsername] = useState('');
  const [credEmail, setCredEmail] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [credConfirmPassword, setCredConfirmPassword] = useState('');
  const [showCredPassword, setShowCredPassword] = useState(false);
  const [copiedCredPassword, setCopiedCredPassword] = useState(false);
  const [credError, setCredError] = useState<string | null>(null);
  const [isSavingCreds, setIsSavingCreds] = useState(false);

  const allModules: { key: ModuleKey; label: string; desc: string }[] = [
    { key: 'dashboard', label: 'Executive Dashboard', desc: 'KPI cards, real-time booking charts, occupancy analytics' },
    { key: 'b2c_storefront', label: 'Guest Storefront (B2C)', desc: 'Public website preview & booking flow' },
    { key: 'experience_categories', label: 'Experience Categories', desc: 'Manage categories, thumbnails, & homepage visibility' },
    { key: 'categories_products', label: 'Products & Packages', desc: 'Catalog, pricing tiers, inclusions, & deck selection' },
    { key: 'packages_pricing', label: 'Seasonal Rates & Combos', desc: 'Seasonal pricing calendar, combo packages, date availability' },
    { key: 'events_management', label: 'Events & Celebrations', desc: 'Create event packages, categories, hourly rates, and food policies' },
    { key: 'holiday_homes', label: 'Holiday Homes & Hotel Rooms', desc: 'Waterfront suites, rooms, DTCM permits, deposits' },
    { key: 'inventory', label: 'Cruise & Yacht Supplies', desc: 'Supplies, beverages, marine safety equipment' },
    { key: 'reservations', label: 'Reservations & Manifest', desc: 'Guest manifest, QR barcode scanning, check-in' },
    { key: 'table_management', label: 'Table & Deck Management', desc: 'Allocate guests to Main & Upper Deck floor-plan tables per reservation & package' },
    { key: 'whatsapp_crm', label: 'WhatsApp Business CRM', desc: 'Message & marketing templates connected to WhatsApp Business API & daily manifest' },
    { key: 'accounts_finance', label: 'Accounts & Finance', desc: 'Daily/weekly/monthly cashbook, invoices, sales, purchases, receipts & payments' },
    { key: 'revenue_analytics', label: 'Revenue & Margins', desc: 'Financial reports, gross-to-net margins, VAT' },
    { key: 'ota_channels', label: 'OTA Channel APIs', desc: 'Viator, GetYourGuide, Airbnb channel sync' },
    { key: 'developer_apis', label: 'Developer Partner APIs', desc: 'API keys, webhooks, rate limits' },
    { key: 'product_embed_generator', label: 'Widget & Code Embed Generator', desc: 'Generate HTML, JS, React, or JSON embed widgets for external websites' },
    { key: 'payment_gateway', label: 'Payment Gateways & Keys', desc: 'Stripe, Telr, Network International, Cash/Terminal' },
    { key: 'b2b_approvals', label: 'B2B Partner Verification & KYC', desc: 'Travel agents, trade license verification, credit line' },
    { key: 'audit_logs', label: 'Backend System Logs', desc: 'Audit trails, staff activities, security events' },
    { key: 'white_label', label: 'White-Label Branding', desc: 'Domain, logo, colors, company branding' },
    { key: 'on_page_seo_cms', label: 'On-Page SEO & CMS Pages', desc: 'On-page SEO, meta tags, Schema.org JSON-LD, CMS page builder' },
    { key: 'user_management', label: 'Staff User Management & RBAC', desc: 'Control staff credentials, access, names, emails, and roles' }
  ];

  const roleCounts = useMemo(
    () => ({
      all: users.length,
      staff: users.filter((u) => u.role === 'staff').length,
      b2b_partner: users.filter((u) => u.role === 'b2b_partner').length,
      other: users.filter((u) => u.role === 'super_admin' || u.role === 'b2c_customer').length
    }),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === 'staff' && u.role !== 'staff') return false;
      if (roleFilter === 'b2b_partner' && u.role !== 'b2b_partner') return false;
      if (roleFilter === 'other' && u.role !== 'super_admin' && u.role !== 'b2c_customer') {
        return false;
      }

      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, searchQuery]);

  const handleModuleToggle = (mod: ModuleKey) => {
    setFormSelectedModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleOpenAddModal = () => {
    if (!isSuperAdmin) {
      notifyError('Only Super Admin can create portal staff accounts.');
      return;
    }
    setFormName('');
    setFormUsername('');
    setUsernameManuallyEdited(false);
    setFormEmail('');
    setFormRole('staff');
    setFormDepartment('check_in');
    setFormActive(true);
    setFormSelectedModules(DEFAULT_MODULES_BY_DEPARTMENT.check_in);
    setFormPassword('');
    setFormConfirmPassword('');
    setShowFormPassword(false);
    setFormError(null);
    setIsAddUserModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    if (!isSuperAdmin) {
      notifyError('Only Super Admin can modify staff accounts or credentials.');
      return;
    }
    setEditingUser(user);
    setFormName(user.role === 'super_admin' ? 'Super Admin' : user.name);
    setFormUsername(user.username || user.email.split('@')[0] || '');
    setUsernameManuallyEdited(true);
    setFormEmail(user.email);
    setFormRole(user.role);
    setFormDepartment(user.department || 'reservations');
    setFormActive(user.active);
    setFormSelectedModules([...user.allowedModules]);
    setFormPassword('');
    setFormConfirmPassword('');
    setShowFormPassword(false);
    setFormError(null);
  };

  const handleOpenCredentialsModal = (user: User) => {
    if (!isSuperAdmin) {
      notifyError('Only Super Admin can edit staff usernames and passwords.');
      return;
    }
    if (user.id === currentUser?.id) {
      notifyInfo('Select another staff member row to update their portal credentials.');
      return;
    }
    setCredentialTargetUser(user);
    setCredUsername(user.username || user.email.split('@')[0] || '');
    setCredEmail(user.email);
    setCredPassword('');
    setCredConfirmPassword('');
    setShowCredPassword(false);
    setCopiedCredPassword(false);
    setCredError(null);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setFormError(null);

    if (!formName.trim() || !formEmail.trim()) {
      setFormError('Full name and work email are required.');
      return;
    }

    const cleanUsername = normalizeUsername(formUsername || formEmail.split('@')[0] || '');
    const usernameErr = validateUsername(cleanUsername);
    if (usernameErr) {
      setFormError(usernameErr);
      return;
    }

    if (formPassword || formConfirmPassword) {
      const pwErr = validatePasswordStrength(formPassword);
      if (pwErr) {
        setFormError(pwErr);
        return;
      }
      if (formPassword !== formConfirmPassword) {
        setFormError('Password and confirmation password do not match.');
        return;
      }
    } else {
      setFormError('Please enter an initial password (minimum 8 characters) for this account.');
      return;
    }

    setIsSavingForm(true);
    try {
      const result = await addUser(
        {
          id: `user-${Date.now()}`,
          name: formName.trim(),
          username: cleanUsername,
          email: formEmail.trim().toLowerCase(),
          role: formRole,
          department: formRole === 'staff' ? formDepartment : undefined,
          allowedModules:
            formRole === 'super_admin' ? allModules.map((m) => m.key) : formSelectedModules,
          active: formActive
        },
        formPassword
      );

      if (!result.ok) {
        setFormError(result.error || 'Could not create staff user.');
        return;
      }

      notifySuccess(`Created "${formName.trim()}" (@${cleanUsername}) with custom credentials.`);
      setIsAddUserModalOpen(false);
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !isSuperAdmin) return;
    setFormError(null);

    if (!formName.trim() || !formEmail.trim()) {
      setFormError('Staff name and work email are required.');
      return;
    }

    const cleanUsername = normalizeUsername(formUsername);
    const usernameErr = validateUsername(cleanUsername);
    if (usernameErr) {
      setFormError(usernameErr);
      return;
    }

    const isOtherUser = editingUser.id !== currentUser?.id;
    const wantsPasswordReset = isOtherUser && (formPassword.length > 0 || formConfirmPassword.length > 0);

    if (wantsPasswordReset) {
      const pwErr = validatePasswordStrength(formPassword);
      if (pwErr) {
        setFormError(pwErr);
        return;
      }
      if (formPassword !== formConfirmPassword) {
        setFormError('New password and confirmation password do not match.');
        return;
      }
    }

    setIsSavingForm(true);
    try {
      const profileResult = updateUser(editingUser.id, {
        name: formName.trim(),
        username: cleanUsername,
        email: formEmail.trim().toLowerCase(),
        role: formRole,
        department: formRole === 'staff' ? formDepartment : undefined,
        allowedModules:
          formRole === 'super_admin' ? allModules.map((m) => m.key) : formSelectedModules,
        active: formActive
      });

      if (!profileResult.ok) {
        setFormError(profileResult.error || 'Failed to update staff profile.');
        return;
      }

      if (wantsPasswordReset) {
        const credResult = await updateUserCredentials(editingUser.id, {
          username: cleanUsername,
          email: formEmail.trim().toLowerCase(),
          password: formPassword
        });
        if (!credResult.ok) {
          setFormError(credResult.error || 'Profile saved, but password update failed.');
          return;
        }
      }

      notifySuccess(
        wantsPasswordReset
          ? `Updated profile, access & password for "${formName.trim()}" (@${cleanUsername}).`
          : `Updated permissions & profile for "${formName.trim()}" (@${cleanUsername}).`
      );
      setEditingUser(null);
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credentialTargetUser || !isSuperAdmin) return;
    setCredError(null);

    const cleanUsername = normalizeUsername(credUsername);
    const usernameErr = validateUsername(cleanUsername);
    if (usernameErr) {
      setCredError(usernameErr);
      return;
    }

    const cleanEmail = credEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setCredError('Please enter a valid work email address.');
      return;
    }

    const wantsPasswordUpdate = credPassword.length > 0 || credConfirmPassword.length > 0;
    if (wantsPasswordUpdate) {
      const pwErr = validatePasswordStrength(credPassword);
      if (pwErr) {
        setCredError(pwErr);
        return;
      }
      if (credPassword !== credConfirmPassword) {
        setCredError('New password and confirmation password do not match.');
        return;
      }
    }

    setIsSavingCreds(true);
    try {
      const result = await updateUserCredentials(credentialTargetUser.id, {
        username: cleanUsername,
        email: cleanEmail,
        ...(wantsPasswordUpdate ? { password: credPassword } : {})
      });

      if (!result.ok) {
        setCredError(result.error || 'Could not update credentials.');
        return;
      }

      notifySuccess(
        wantsPasswordUpdate
          ? `Credentials & password updated for ${credentialTargetUser.name} (@${cleanUsername}).`
          : `Login username/email updated for ${credentialTargetUser.name} (@${cleanUsername}).`
      );
      setCredentialTargetUser(null);
    } finally {
      setIsSavingCreds(false);
    }
  };

  const handleGenerateCredPassword = () => {
    const generated = generateStrongPassword(12);
    setCredPassword(generated);
    setCredConfirmPassword(generated);
    setShowCredPassword(true);
    setCopiedCredPassword(false);
    setCredError(null);
  };

  const handleGenerateFormPassword = () => {
    const generated = generateStrongPassword(12);
    setFormPassword(generated);
    setFormConfirmPassword(generated);
    setShowFormPassword(true);
    setFormError(null);
  };

  const handleCopyCredPassword = async () => {
    if (!credPassword) return;
    try {
      await navigator.clipboard.writeText(credPassword);
      setCopiedCredPassword(true);
      notifyInfo('Temporary password copied to clipboard.');
      setTimeout(() => setCopiedCredPassword(false), 2000);
    } catch {
      notifyInfo('Copy the visible password manually before saving.');
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn font-sans">
      {/* Top Header Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-[12px]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f] mb-1">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Access Governance &amp; Staff Credentials</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-display text-slate-900 tracking-tight">
            Staff User Management &amp; RBAC
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Super Admin panel to manage staff usernames, reset login passwords, update work emails, and assign module access across the portal.
          </p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002d73] rounded-[8px] transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>
        )}
      </div>

      {/* Non-Admin Protection Banner */}
      {!isSuperAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-[12px] p-4 flex items-start gap-3 text-xs text-amber-900">
          <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Read-Only View</p>
            <p className="text-amber-800 mt-0.5">
              Only an authorized Super Admin can edit staff usernames, reset passwords, or modify module permissions.
            </p>
          </div>
        </div>
      )}

      {/* Search & Role Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, @username, email, or department..."
            className="w-full min-h-[40px] bg-white border border-slate-200 rounded-[8px] pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f]"
          />
        </div>

        <div
          role="group"
          aria-label="Filter accounts by role"
          className="flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs overflow-x-auto"
        >
          {(
            [
              { key: 'all', label: `All (${roleCounts.all})` },
              { key: 'staff', label: `Staff (${roleCounts.staff})` },
              { key: 'b2b_partner', label: `B2B Partners (${roleCounts.b2b_partner})` },
              { key: 'other', label: `Admin & Guests (${roleCounts.other})` }
            ] as { key: RoleFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRoleFilter(tab.key)}
              className={`px-3 py-1.5 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                roleFilter === tab.key
                  ? 'bg-white text-[#00388f] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Staff & Users Matrix */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              No portal accounts match "{searchQuery}"
            </p>
            <p className="text-xs text-slate-500">
              Clear the search query or switch role tabs to view staff credentials.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setRoleFilter('all');
              }}
              className="mt-2 px-3.5 py-2 rounded-[8px] border border-slate-200 text-xs font-semibold text-[#00388f] hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< 768px) */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredUsers.map((user) => {
                const isSuper = user.role === 'super_admin';
                const isSelf = user.id === currentUser?.id;
                const displayName = isSuper ? 'Super Admin' : user.name;
                const displayUsername = user.username || user.email.split('@')[0];

                return (
                  <div key={user.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-sm">
                          {displayName}
                          {isSelf && (
                            <span className="ml-2 text-[11px] font-medium text-[#00388f]">
                              · Current Session
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-slate-600 mt-0.5 truncate">
                          @{displayUsername} · {user.email}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          user.active ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {user.active ? 'Active' : 'Disabled'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-slate-800 capitalize">
                        {isSuper
                          ? 'Super Admin'
                          : user.role === 'staff'
                          ? getStaffRoleDisplayLabel(user.department)
                          : user.role.replace('_', ' ')}
                      </span>
                      {(user.department === 'table_allocation' || user.department === 'guest_support') && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[11px] font-medium text-slate-500">
                            Amounts hidden in manifest
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px]">
                        {user.passwordHash
                          ? `Custom password${user.passwordUpdatedAt ? ` (${user.passwordUpdatedAt})` : ''}`
                          : 'Default demo passcode'}
                      </span>
                    </div>

                    {isSuperAdmin && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleOpenCredentialsModal(user)}
                            className="min-h-[40px] px-3 py-2 rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] border border-[#00388f]/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Credentials</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(user)}
                          className="min-h-[40px] px-3 py-2 rounded-[8px] border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#00388f]" />
                          <span>Edit Access</span>
                        </button>
                        {!isSuper && (
                          <button
                            type="button"
                            onClick={() => {
                              toggleUserStatus(user.id);
                              notifyInfo(
                                `${user.name} account ${user.active ? 'disabled' : 'activated'}.`
                              );
                            }}
                            className="min-h-[40px] px-3 py-2 rounded-[8px] border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                          >
                            {user.active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                    <th className="py-3.5 px-4">Staff Member &amp; Login ID</th>
                    <th className="py-3.5 px-4">Role &amp; Department</th>
                    <th className="py-3.5 px-4">Credential Status</th>
                    <th className="py-3.5 px-4">Assigned Modules</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((user) => {
                    const isSuper = user.role === 'super_admin';
                    const isSelf = user.id === currentUser?.id;
                    const displayName = isSuper ? 'Super Admin' : user.name;
                    const displayUsername = user.username || user.email.split('@')[0];

                    return (
                      <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* User Profile & Login Identifier */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-[8px] flex items-center justify-center font-bold text-xs text-white shrink-0 ${
                                isSuper ? 'bg-[#00388f]' : 'bg-slate-700'
                              }`}
                            >
                              {isSuper ? 'SA' : user.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-xs">
                                  {displayName}
                                </span>
                                {isSelf && (
                                  <span className="text-[11px] font-medium text-[#00388f]">
                                    · Current Session
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-slate-600 mt-0.5 tabular-nums">
                                <span className="font-semibold text-[#00388f]">
                                  @{displayUsername}
                                </span>
                                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span>{user.email}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Department & Role */}
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-800 block text-xs">
                            {isSuper
                              ? 'Super Admin'
                              : user.role === 'staff'
                              ? getStaffRoleDisplayLabel(user.department)
                              : user.role.replace('_', ' ')}
                          </span>
                          {user.role === 'staff' && user.department && (
                            <span className="text-[11px] text-slate-500">
                              {user.department === 'table_allocation' || user.department === 'guest_support'
                                ? 'Guest manifest only · Financial amounts hidden'
                                : user.department === 'check_in'
                                ? 'Dock check-in & boarding manifest'
                                : `${user.department} department`}
                            </span>
                          )}
                        </td>

                        {/* Credential Status */}
                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          {user.passwordHash ? (
                            <div>
                              <span className="text-[11px] font-semibold text-emerald-700 block">
                                Custom Password Set
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {user.passwordUpdatedAt
                                  ? `Updated ${user.passwordUpdatedAt}`
                                  : 'Encrypted PBKDF2'}
                              </span>
                            </div>
                          ) : (
                            <div>
                              <span className="text-[11px] font-medium text-slate-700 block">
                                Default Passcode
                              </span>
                              <span className="text-[11px] text-slate-400">
                                Not yet rotated
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Assigned Modules (clean text summary, no pill clutter) */}
                        <td className="py-3.5 px-4 max-w-[260px]">
                          {isSuper ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#00388f]">
                              <Shield className="w-3.5 h-3.5 shrink-0" />
                              <span>All {allModules.length} system modules</span>
                            </span>
                          ) : (
                            <div className="text-[11px] text-slate-600 leading-relaxed">
                              {user.allowedModules.length === 0 ? (
                                <span className="text-slate-400">No modules assigned</span>
                              ) : (
                                <>
                                  {user.allowedModules
                                    .slice(0, 3)
                                    .map((modKey) => {
                                      const modInfo = allModules.find((m) => m.key === modKey);
                                      return modInfo?.label.split(' ')[0] || modKey;
                                    })
                                    .join(' · ')}
                                  {user.allowedModules.length > 3 && (
                                    <span className="text-slate-400 font-mono">
                                      {' '}
                                      +{user.allowedModules.length - 3} more
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Account Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold ${
                              user.active ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {user.active ? 'Active' : 'Disabled'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {isSuperAdmin ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenCredentialsModal(user)}
                                  className="px-2.5 py-1.5 rounded-[8px] border border-[#00388f]/25 bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  title="Edit username, email, and reset login password"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                  <span>Credentials</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(user)}
                                className="px-2.5 py-1.5 rounded-[8px] border border-slate-200 hover:border-[#00388f] bg-white hover:bg-slate-50 text-slate-700 hover:text-[#00388f] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                title="Edit profile, username, role, and module access"
                              >
                                <Edit2 className="w-3.5 h-3.5 text-[#00388f]" />
                                <span>{isSelf ? 'Edit Profile' : 'Edit Access'}</span>
                              </button>

                              {!isSuper && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleUserStatus(user.id);
                                    notifyInfo(
                                      `${user.name} account ${user.active ? 'disabled' : 'activated'}.`
                                    );
                                  }}
                                  className="px-2.5 py-1.5 rounded-[8px] border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                                >
                                  {user.active ? 'Deactivate' : 'Activate'}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Super Admin only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Dedicated Modal: Change Staff Username & Password Credentials */}
      {credentialTargetUser && isSuperAdmin && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-lg rounded-[12px] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#00388f]">
                  Staff Credential Management
                </div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                  <KeyRound className="w-4 h-4 text-[#00388f]" />
                  <span>Update Login Credentials · {credentialTargetUser.name}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5 capitalize">
                  {credentialTargetUser.role.replace('_', ' ')}
                  {credentialTargetUser.department
                    ? ` · ${credentialTargetUser.department} department`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCredentialTargetUser(null)}
                className="p-2 rounded-[8px] text-slate-400 hover:text-slate-700 bg-white border border-slate-200 cursor-pointer shrink-0"
                aria-label="Close credentials dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCredentials} className="p-5 space-y-4 text-xs">
              {credError && (
                <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {credError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Portal Username *</span>
                  <input
                    type="text"
                    required
                    value={credUsername}
                    onChange={(e) => setCredUsername(e.target.value)}
                    placeholder="e.g. kareem.ops"
                    className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 font-mono text-slate-900 outline-none focus:border-[#00388f]"
                  />
                  <span className="text-[11px] text-slate-500 block">
                    3–32 chars (letters, numbers, . _ -)
                  </span>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Work Login Email *</span>
                  <input
                    type="email"
                    required
                    value={credEmail}
                    onChange={(e) => setCredEmail(e.target.value)}
                    placeholder="staff@celesteholidays.com"
                    className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 font-mono text-slate-900 outline-none focus:border-[#00388f]"
                  />
                  <span className="text-[11px] text-slate-500 block">
                    Staff can sign in with username or email
                  </span>
                </label>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Set New Password
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Leave blank to keep existing password and update username/email only.
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleGenerateCredPassword}
                      className="px-2.5 py-1.5 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Generate</span>
                    </button>
                    {credPassword && (
                      <button
                        type="button"
                        onClick={handleCopyCredPassword}
                        className="px-2.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-[#00388f] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCredPassword ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedCredPassword ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">New Password</span>
                    <div className="relative">
                      <input
                        type={showCredPassword ? 'text' : 'password'}
                        value={credPassword}
                        onChange={(e) => setCredPassword(e.target.value)}
                        placeholder="Min 8 characters"
                        autoComplete="new-password"
                        className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] pl-3 pr-9 py-2 font-mono text-slate-900 outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCredPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label={showCredPassword ? 'Hide password' : 'Show password'}
                      >
                        {showCredPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">Confirm New Password</span>
                    <input
                      type={showCredPassword ? 'text' : 'password'}
                      value={credConfirmPassword}
                      onChange={(e) => setCredConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                      className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 font-mono text-slate-900 outline-none focus:border-[#00388f]"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCredentialTargetUser(null)}
                  className="px-4 py-2 min-h-[38px] rounded-[8px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCreds}
                  className="px-5 py-2 min-h-[38px] rounded-[8px] bg-[#00388f] hover:bg-[#002d73] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isSavingCreds ? 'Updating...' : 'Save Credentials'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Profile, Credentials & Module Access Modal */}
      {editingUser && isSuperAdmin && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-xl rounded-[12px] p-5 sm:p-6 my-auto">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3.5">
              <div>
                <span className="text-[11px] font-semibold text-[#00388f] block">
                  RBAC Security Governance
                </span>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-[#00388f]" />
                  <span>Edit Staff Profile &amp; Module Access</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1.5 rounded-[8px] border border-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Staff Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold font-mono outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold font-mono outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    User Role *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold outline-none focus:border-[#00388f] cursor-pointer"
                  >
                    <option value="super_admin">Super Admin (Full Unrestricted Access)</option>
                    <option value="staff">Operations Staff</option>
                    <option value="b2b_partner">B2B Travel Partner</option>
                    <option value="b2c_customer">Customer / Guest</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Staff Function / Department
                  </label>
                  <select
                    value={formDepartment}
                    onChange={(e) => {
                      const nextDept = e.target.value as StaffDepartment;
                      setFormDepartment(nextDept);
                    }}
                    disabled={formRole !== 'staff'}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold outline-none focus:border-[#00388f] cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="check_in">Check-In Staff (Dock Boarding &amp; Manifest)</option>
                    <option value="table_allocation">Table Allocation Staff (Seating Only · Amounts Hidden)</option>
                    <option value="guest_support">Guest Support Staff (Guest Info &amp; Seating · Amounts Hidden)</option>
                    <option value="reservations">Reservations &amp; Manifest</option>
                    <option value="inventory">Fleet &amp; Cruise Supplies Inventory</option>
                    <option value="hospitality">Holiday Homes &amp; Hotel Rooms</option>
                    <option value="tours">City Tours &amp; Yacht Excursions</option>
                    <option value="finance">Finance &amp; Revenue Audit</option>
                    <option value="all">Cross-Department Operations</option>
                  </select>
                  {formRole === 'staff' &&
                    (formDepartment === 'table_allocation' || formDepartment === 'guest_support') && (
                      <p className="mt-1 text-[11px] text-[#00388f] font-medium">
                        Booking amounts &amp; financial totals are automatically hidden in Manifest for this role.
                      </p>
                    )}
                </div>
              </div>

              {/* Optional Password Reset inside Edit Access for other staff */}
              {editingUser.id !== currentUser?.id && (
                <div className="p-3.5 bg-slate-50 rounded-[10px] border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      Reset Password (Optional)
                    </span>
                    <button
                      type="button"
                      onClick={handleGenerateFormPassword}
                      className="px-2 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#00388f] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Generate</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <input
                        type={showFormPassword ? 'text' : 'password'}
                        value={formPassword}
                        onChange={(e) => setFormPassword(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        autoComplete="new-password"
                        className="w-full min-h-[36px] bg-white border border-slate-300 rounded-[8px] pl-3 pr-9 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label={showFormPassword ? 'Hide password' : 'Show password'}
                      >
                        {showFormPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <input
                      type={showFormPassword ? 'text' : 'password'}
                      value={formConfirmPassword}
                      onChange={(e) => setFormConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                      className="w-full min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#00388f]"
                    />
                  </div>
                </div>
              )}

              {/* Status Toggle */}
              <div className="p-3 bg-slate-50 rounded-[10px] border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Account Active Status</p>
                  <p className="text-[11px] text-slate-500">
                    Enable or disable access to the backend console
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="w-4 h-4 text-[#00388f] rounded"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    {formActive ? 'Active' : 'Disabled'}
                  </span>
                </label>
              </div>

              {/* Module Permissions Checkbox Matrix */}
              <div>
                <div className="text-slate-700 font-semibold text-xs mb-2 flex items-center justify-between">
                  <span>Assigned System Modules &amp; Permissions</span>
                  <span className="text-[11px] text-[#00388f] font-mono tabular-nums">
                    {formSelectedModules.length} selected
                  </span>
                </div>

                {formRole === 'super_admin' ? (
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-[10px] text-[#00388f] text-xs font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00388f] shrink-0" />
                    <span>
                      Super Admin automatically receives unrestricted access across all operational modules.
                    </span>
                  </div>
                ) : (
                  <div className="max-h-48 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#f8fafc] p-3 rounded-[10px] border border-slate-200">
                    {allModules.map((m) => {
                      const checked = formSelectedModules.includes(m.key);
                      return (
                        <label
                          key={m.key}
                          className={`flex items-start gap-2.5 p-2 rounded-[8px] border transition-colors cursor-pointer ${
                            checked
                              ? 'bg-blue-50/80 border-blue-200 text-[#00388f]'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleModuleToggle(m.key)}
                            className="w-4 h-4 mt-0.5 text-[#00388f] rounded"
                          />
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold block leading-tight">
                              {m.label}
                            </span>
                            <span className="text-[11px] text-slate-500 line-clamp-1">
                              {m.desc}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 min-h-[38px] rounded-[8px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingForm}
                  className="px-5 py-2 min-h-[38px] font-semibold text-xs text-white bg-[#00388f] hover:bg-[#002d73] disabled:opacity-60 rounded-[8px] cursor-pointer transition-colors"
                >
                  {isSavingForm ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Member Modal */}
      {isAddUserModalOpen && isSuperAdmin && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-xl rounded-[12px] p-5 sm:p-6 my-auto">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3.5">
              <div>
                <span className="text-[11px] font-semibold text-[#00388f] block">
                  RBAC Security Governance
                </span>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#00388f]" />
                  <span>Add Staff Member &amp; Set Credentials</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1.5 rounded-[8px] border border-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Layla Al Mansoori"
                    value={formName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormName(val);
                      if (!usernameManuallyEdited) {
                        setFormUsername(normalizeUsername(val));
                      }
                    }}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="layla.almansoori"
                    value={formUsername}
                    onChange={(e) => {
                      setUsernameManuallyEdited(true);
                      setFormUsername(e.target.value);
                    }}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold font-mono outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="layla@celesteholidays.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold font-mono outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-[10px] border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    Initial Login Password *
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateFormPassword}
                    className="px-2 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#00388f] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Generate</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <input
                      type={showFormPassword ? 'text' : 'password'}
                      required
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      autoComplete="new-password"
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] pl-3 pr-9 py-2 font-mono text-xs text-slate-900 outline-none focus:border-[#00388f]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showFormPassword ? 'Hide password' : 'Show password'}
                    >
                      {showFormPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    required
                    value={formConfirmPassword}
                    onChange={(e) => setFormConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    User Role *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold outline-none focus:border-[#00388f] cursor-pointer"
                  >
                    <option value="staff">Operations Staff</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="b2b_partner">B2B Travel Partner</option>
                    <option value="b2c_customer">Customer / Guest</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold text-xs mb-1">
                    Staff Role Preset / Department *
                  </label>
                  <select
                    value={formDepartment}
                    onChange={(e) => {
                      const nextDept = e.target.value as StaffDepartment;
                      setFormDepartment(nextDept);
                      if (formRole === 'staff') {
                        setFormSelectedModules(DEFAULT_MODULES_BY_DEPARTMENT[nextDept]);
                      }
                    }}
                    disabled={formRole !== 'staff'}
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-semibold outline-none focus:border-[#00388f] cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="check_in">Check-In Staff (Dock Boarding &amp; Manifest)</option>
                    <option value="table_allocation">Table Allocation Staff (Seating Only · Amounts Hidden)</option>
                    <option value="guest_support">Guest Support Staff (Guest Info &amp; Seating · Amounts Hidden)</option>
                    <option value="reservations">Reservations &amp; Manifest</option>
                    <option value="inventory">Fleet &amp; Cruise Supplies Inventory</option>
                    <option value="hospitality">Holiday Homes &amp; Hotel Rooms</option>
                    <option value="tours">City Tours &amp; Yacht Excursions</option>
                    <option value="finance">Finance &amp; Revenue Audit</option>
                    <option value="all">Cross-Department Operations</option>
                  </select>
                  {formRole === 'staff' &&
                    (formDepartment === 'table_allocation' || formDepartment === 'guest_support') && (
                      <p className="mt-1 text-[11px] text-[#00388f] font-medium">
                        Booking amounts &amp; financial totals are automatically hidden in Manifest for this role.
                      </p>
                    )}
                </div>
              </div>

              {/* Module Checklist */}
              <div>
                <div className="text-slate-700 font-semibold text-xs mb-2 flex items-center justify-between">
                  <span>Assign Allowed System Modules</span>
                  <span className="text-[11px] text-[#00388f] font-mono tabular-nums">
                    {formSelectedModules.length} selected
                  </span>
                </div>

                <div className="max-h-48 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#f8fafc] p-3 rounded-[10px] border border-slate-200">
                  {allModules.map((m) => {
                    const checked = formSelectedModules.includes(m.key);
                    return (
                      <label
                        key={m.key}
                        className={`flex items-start gap-2.5 p-2 rounded-[8px] border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-blue-50/80 border-blue-200 text-[#00388f]'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleModuleToggle(m.key)}
                          className="w-4 h-4 mt-0.5 text-[#00388f] rounded"
                        />
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold block leading-tight">
                            {m.label}
                          </span>
                          <span className="text-[11px] text-slate-500 line-clamp-1">
                            {m.desc}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2 min-h-[38px] rounded-[8px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingForm}
                  className="px-5 py-2 min-h-[38px] font-semibold text-xs text-white bg-[#00388f] hover:bg-[#002d73] disabled:opacity-60 rounded-[8px] cursor-pointer transition-colors"
                >
                  {isSavingForm ? 'Creating...' : 'Create Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
