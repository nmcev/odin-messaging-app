import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import editIcon from '../assets/edit.svg';
import { UserPage } from './UserPage';
import { useParams } from 'react-router-dom';
import { BackButton } from '../components/BackButton';
import { avatarProps } from '../utils/avatar';
import { IMAGE_ACCEPT, prepareForUpload, useObjectUrl } from '../utils/image';
import { avatarUrl } from '../utils/message';

export const ProfilePage: React.FC = () => {
  const { username } = useParams();
  const authContext = useContext(AuthContext);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // the picked picture shows right away while it uploads
  const pendingUrl = useObjectUrl(pendingImage);

  if (!authContext) {
    return null;
  }

  const { currentUser, logout, setCurrentUser, isValid, token } = authContext;

  if (currentUser && currentUser.user.username !== username) {
    return <UserPage username={username} />;
  }

  if (!currentUser && !isValid) {
    return <UserPage username={username} />;
  }

const handleImageChange = async (
  e: React.ChangeEvent<HTMLInputElement>
) => {
  const file = e.target.files?.[0];
  // reset so picking the same file again still fires onChange
  e.target.value = '';

  if (!file || saving) {
    return;
  }

  setSaving(true);
  setError(null);
  try {
    // avatars are shown small: 512px is plenty and uploads in a moment instead of seconds
    const { file: image, canPreview } = await prepareForUpload(file, 512);
    if (canPreview) setPendingImage(image);

    const formData = new FormData();
    formData.append('file', image);

    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/upload`,
      {
        method: 'POST',
        headers: {
          Authorization: `${token}`,
        },
        body: formData,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Image upload failed: ${errorText}`);
    }

    const { url } = await response.json();

    const saveResponse = await fetch(
      `${import.meta.env.VITE_API_URL}/api/profile`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `${token}`,
        },
        body: JSON.stringify({
          profilePic: url,
        }),
      }
    );

    if (!saveResponse.ok) {
      throw new Error(`Saving profile picture failed: ${await saveResponse.text()}`);
    }

    if (setCurrentUser) {
      setCurrentUser({
        ...currentUser,
        user: {
          ...currentUser.user,
          profilePic: url,
        },
      });
    }
  } catch (error) {
    console.error('Error uploading image:', error);
    setError('Could not update your picture. Try again.');
  } finally {
    setPendingImage(null);
    setSaving(false);
  }
};
  return (
    <section className="flex flex-col items-center justify-center min-h-dvh w-full bg-gray-100 dark:bg-[#2b2b2b] px-5 pt-20 pb-5">
      <BackButton />
      <div className="bg-white shadow-lg rounded-lg p-6 max-w-sm w-full">
        <div className="flex flex-col items-center ">
          <div className="w-32 h-32 rounded-full relative border-4 border-indigo-500 shadow-lg ">
            <img
              src={pendingUrl ?? avatarUrl(currentUser.user.profilePic, true)}
              alt="profile"
              {...avatarProps}
              className="w-full h-full object-cover rounded-full"
            />
            {saving && (
              <div role="status" className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                <div className="w-10 h-10 rounded-full border-4 border-white/30 border-t-white animate-spin" />
                <span className="sr-only">Uploading picture…</span>
              </div>
            )}
            <label
              className={`absolute right-0 bottom-0 bg-indigo-500 text-white p-2 rounded-full shadow-md transition ${
                saving ? 'opacity-50 cursor-not-allowed' : 'hover:bg-indigo-600 cursor-pointer'
              }`}
            >
              <img src={editIcon} alt="edit icon" />
              <input
                type="file"
                onChange={handleImageChange}
                className="hidden"
                accept={IMAGE_ACCEPT}
                disabled={saving}
              />
            </label>
          </div>
          {saving && <p className="mt-3 text-sm text-indigo-600">Updating picture…</p>}
          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
          <h2 className="mt-4 text-2xl font-bold text-indigo-600">{currentUser.user.username}</h2>
          <p className="mt-2 text-sm text-gray-500">Joined at: {currentUser.joinedAt}</p>
        </div>
        <div className="mt-4 flex flex-col items-center space-y-2">

          <button onClick={logout} className="bg-red-500 text-white px-4 py-2 rounded-full shadow-md hover:bg-red-600 transition">
            Log Out
          </button>
        </div>
      </div>
    </section>
  );
};
