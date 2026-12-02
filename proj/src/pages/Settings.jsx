import { useAuth } from "../context/AuthContext";
import UserShell from "../components/UserShell";
import ThemePicker from "../components/ThemePicker";
 
export default function Settings() {
  const { user } = useAuth();
 
  return (
    <UserShell active="settings">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">Settings</h1>
          <p className="text-sm text-muted">Personalize how Password Manager for Dummies looks.</p>
        </div>
        <span className="text-sm text-muted bg-panel-2/60 border border-line rounded-full px-4 py-2">
          {user.email}
        </span>
      </div>
 
      <ThemePicker />
    </UserShell>
  );
}