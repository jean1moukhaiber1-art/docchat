
import { useEffect, useState } from 'react';

import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import Uploader from './components/Uploader';
import Chat from './components/Chat';

function App() {
  const [user, setUser] = useState(null);
  const [documentId, setDocumentId] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check the user's session and restore uploaded documents
  useEffect(() => {
    async function checkUser() {
      try {
        const res = await fetch('/api/me', {
          credentials: 'include'
        });

        const data = await res.json();

        // Restore registration status from the backend
        setRegistrationOpen(data.registrationOpen);

        if (data.user) {
          setUser(data.user);

          const docsRes = await fetch('/api/documents', {
            credentials: 'include'
          });

          const docsData = await docsRes.json();

          if (docsRes.ok && docsData.documents) {
            setDocuments(docsData.documents);

            if (docsData.documents.length > 0) {
              setDocumentId(docsData.documents[0].id);
            }
          }
        }
      } catch (error) {
        console.error('Could not restore session:', error);
      } finally {
        setCheckingSession(false);
      }
    }

    checkUser();
  }, []);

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
      setDocuments([]);
    } catch (error) {
      console.error(error);
      alert('Could not log out. Please try again.');
    }
  }

  if (checkingSession) {
    return <p>Checking your session...</p>;
  }

  if (!user) {
    return (
      <main>
        <h1>DocChat</h1>
        <p>Your personal study assistant.</p>

        {showRegister ? (
          <>
            <h2>Create an account</h2>

            <RegisterForm
              onLoggedIn={setUser}
              disabled={!registrationOpen}
            />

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

  return (
    <main>
      <h1>Welcome to DocChat, {user.name}!</h1>

      <button onClick={handleLogout}>
        Log out
      </button>

      <hr />

      <Uploader
        onUploaded={(id) => {
          setDocumentId(id);
          setDocuments((previous) => [
            { id, title: 'New document' },
            ...previous
          ]);
        }}
      />

      {documents.length > 0 && (
        <div>
          <h3>Your uploaded documents</h3>

          <select
            value={documentId || ''}
            onChange={(e) => setDocumentId(Number(e.target.value))}
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title}
              </option>
            ))}
          </select>
        </div>
      )}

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
