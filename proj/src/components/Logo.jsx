import { Lock } from "lucide-react";
 
export default function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 rounded-xl bg-gold flex items-center justify-center shadow-lg shadow-gold/20">
        <Lock size={22} className="text-night" strokeWidth={2.5} />
      </div>
      <div className="font-serif leading-tight">
        <p className="text-white font-bold text-base">Password Manager</p>
        <p className="text-gold font-bold italic text-base">for Dummies</p>
      </div>
    </div>
  );
}