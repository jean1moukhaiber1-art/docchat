import { useState } from 'react';

function RegisterForm({ onLoggedIn, disabled }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, name, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed.');
      } else {
        onLoggedIn(data);
      }
    } catch (error) {
      setError('Could not connect to the server.');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Email
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={disabled}
        />
      </label>

      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={disabled}
        />
      </label>

      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={disabled}
        />
      </label>

      <button disabled={disabled}>Register</button>

      {disabled && (
        <p role="note">
          Sign-up is disabled for this educational demo — new accounts
          can't be created on the live site. Use an account made during
          development.
        </p>
      )}

      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default RegisterForm;