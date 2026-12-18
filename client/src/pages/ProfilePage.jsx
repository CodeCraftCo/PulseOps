import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { TextField } from '../components/ui/Field';
import { RoleBadge } from '../components/ui/Badges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usersApi } from '../services/resources';
import { getErrorMessage, getFieldErrors } from '../utils/helpers';
import { validatePassword } from '../utils/validation';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user.name);
  const [nameError, setNameError] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', password: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setNameError('Name must be at least 2 characters');
    setNameError('');
    setSavingName(true);
    try {
      const res = await usersApi.update(user._id, { name: name.trim() });
      setUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      setNameError(getFieldErrors(err).name || getErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const found = {};
    if (!pw.currentPassword) found.currentPassword = 'Enter your current password';
    const pwProblem = validatePassword(pw.password);
    if (pwProblem) found.password = pwProblem;
    if (pw.confirm !== pw.password) found.confirm = 'Passwords do not match';
    setPwErrors(found);
    if (Object.keys(found).length) return;

    setSavingPw(true);
    try {
      await usersApi.update(user._id, { currentPassword: pw.currentPassword, password: pw.password });
      toast.success('Password changed');
      setPw({ currentPassword: '', password: '', confirm: '' });
    } catch (err) {
      const fields = getFieldErrors(err);
      setPwErrors(Object.keys(fields).length ? fields : { currentPassword: getErrorMessage(err) });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Your profile and password." />
      <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
        <form onSubmit={saveName} noValidate className="card space-y-4 p-6">
          <h2 className="font-semibold">Profile</h2>
          <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={nameError} />
          <TextField label="Email" value={user.email} disabled hint="Email cannot be changed." readOnly />
          <div className="flex items-center gap-2 text-sm">Role: <RoleBadge value={user.role} /></div>
          <Button type="submit" loading={savingName}>Save profile</Button>
        </form>

        <form onSubmit={savePassword} noValidate className="card space-y-4 p-6">
          <h2 className="font-semibold">Change password</h2>
          <TextField label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={pwErrors.currentPassword} />
          <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} error={pwErrors.password} />
          <TextField label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErrors.confirm} />
          <Button type="submit" loading={savingPw}>Change password</Button>
        </form>
      </div>
    </>
  );
}
