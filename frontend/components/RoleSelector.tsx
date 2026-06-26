import React from 'react';

interface RoleSelectorProps {
  selectedRole: string;
  onRoleChange: (role: string) => void;
}

export default function RoleSelector({ selectedRole, onRoleChange }: RoleSelectorProps) {
  return (
    <div className="flex flex-col space-y-2 w-full">
      <label htmlFor="role" className="text-sm font-medium text-gray-700 font-semibold">Select Role</label>
      <select
        id="role"
        value={selectedRole}
        onChange={(e) => onRoleChange(e.target.value)}
        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
      >
        <option value="Patient">Patient</option>
        <option value="Physiotherapist">Physiotherapist</option>
      </select>
    </div>
  );
}
