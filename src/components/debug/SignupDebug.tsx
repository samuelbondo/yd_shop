import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function SignupDebug() {
  const [logs, setLogs] = useState<string[]>([]);
  const [testEmail, setTestEmail] = useState('test@example.com');

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const testSignup = async () => {
    addLog('Starting signup test...');
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email: testEmail,
        password: 'test123456',
        options: {
          data: {
            full_name: 'Test User',
            role: 'customer'
          }
        }
      });

      if (error) {
        addLog(`Signup error: ${error.message}`);
        return;
      }

      addLog(`Signup response: ${JSON.stringify(data, null, 2)}`);
      
      if (data.user) {
        addLog(`User created: ID=${data.user.id}, Email=${data.user.email}`);
        addLog(`Email confirmed: ${data.user.email_confirmed_at ? 'Yes' : 'No'}`);
      }

      if (data.session) {
        addLog('Session created immediately');
      } else {
        addLog('No session - email confirmation required');
      }

    } catch (err: any) {
      addLog(`Exception: ${err.message}`);
    }
  };

  const checkUser = async () => {
    addLog('Checking current user...');
    
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        addLog(`Get user error: ${error.message}`);
        return;
      }

      if (user) {
        addLog(`Current user: ${user.email}, Confirmed: ${user.email_confirmed_at ? 'Yes' : 'No'}`);
      } else {
        addLog('No current user');
      }
    } catch (err: any) {
      addLog(`Exception: ${err.message}`);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="p-6 bg-gray-100 rounded-lg">
      <h3 className="text-lg font-bold mb-4">Signup Debug Tool</h3>
      
      <div className="mb-4">
        <input
          type="email"
          value={testEmail}
          onChange={(e) => setTestEmail(e.target.value)}
          placeholder="Test email"
          className="px-3 py-2 border rounded mr-2"
        />
        <button
          onClick={testSignup}
          className="px-4 py-2 bg-blue-600 text-white rounded mr-2"
        >
          Test Signup
        </button>
        <button
          onClick={checkUser}
          className="px-4 py-2 bg-green-600 text-white rounded mr-2"
        >
          Check User
        </button>
        <button
          onClick={clearLogs}
          className="px-4 py-2 bg-gray-600 text-white rounded"
        >
          Clear Logs
        </button>
      </div>

      <div className="bg-black text-green-400 p-4 rounded font-mono text-sm max-h-96 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="text-gray-500">No logs yet...</div>
        ) : (
          logs.map((log, index) => (
            <div key={index} className="mb-1">{log}</div>
          ))
        )}
      </div>
    </div>
  );
}