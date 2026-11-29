
import { useEffect, useState } from 'react';

import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import Uploader from './components/Uploader';
import Chat from './components/Chat';

function App() {
  const [user, setUser] = useState(null);
  const [documentId, setDocumentId] = useState(null);
  const [showRegister, setShowRegister] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check whether the user already has an active session
  useEffect(() => {
    async function checkUser() {
      try {
        const res = await fetch('/api/me', {
          credentials: 'include'
        });

        const data = await res.json();

        if (data.user) {
          setUser(data.user);
        }
      } catch (error) {
        console.error('Could not check login session:', error);
      } finally {
        setCheckingSession(false);
      }
    }

    checkUser();
  }, []);

  // Log out the current user
  async function handleLogout() {
    try {
      const res = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include'
      });

      if (!res.ok) {
        throw new Error('Logout failed.');
      }

      setUser(null);
      setDocumentId(null);
    } catch (error) {
      console.error(error);
      alert('Could not log out. Please try again.');
    }
  }

  if (checkingSession) {
    return <p>Checking your session...</p>;
  }

  // Show login or registration when nobody is logged in
  if (!user) {
    return (
      <main>
        <h1>DocChat</h1>
        <p>Your personal study assistant.</p>

        {showRegister ? (
          <>
            <h2>Create an account</h2>
            <RegisterForm onLoggedIn={setUser} />

            <p>
              Already have an account?{' '}
              <button onClick={() => setShowRegister(false)}>
                Log in
              </button>
            </p>
          </>
        ) : (
          <>
            <h2>Log in</h2>
            <LoginForm onLoggedIn={setUser} />

            <p>
              Don't have an account?{' '}
              <button onClick={() => setShowRegister(true)}>
                Register
              </button>
            </p>
          </>
        )}
      </main>
    );
  }

  // Show the study assistant after login
  return (
    <main>
      <h1>Welcome to DocChat, {user.name}!</h1>

      <button onClick={handleLogout}>
        Log out
      </button>

      <hr />

      <Uploader onUploaded={setDocumentId} />

      {documentId && (
        <>
          <hr />
          <Chat documentId={documentId} />
        </>
      )}
    </main>
  );
}

export default App;
