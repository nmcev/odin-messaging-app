import React from 'react'
import { OnlineUsersList } from './OnlineUsersList'
import { OfflineUsers } from './OfflineUsers'


interface User {
    username: string;
    _id: string;
    profilePic: string;
    lastMessage: string; 
    lastMessageSendAt: string;
}

interface UserStatusProps {
    onlineUsers: User[];
    offlineUsers: User[];
    results: User[] | null; // null when not searching
    activeChatId: string | null;
    onToggleChat: (user: User) => void;
}

export const UserStatus: React.FC<UserStatusProps> = (
    {
        onlineUsers,
        offlineUsers,
        results,
        activeChatId,
        onToggleChat
        
    
    }

) => {
  return (

<>
    {onlineUsers.length > 0 && !results && (
        <>
          <div className='border-b-[1px] border-gray-300 dark:border-gray-600 mx-4 mt-5'>
            <h2 className='text-xl font-bold text-gray-800 dark:text-gray-200 poppins-bold'>Online Users</h2>
          </div>
          <OnlineUsersList users={onlineUsers} activeChatId={activeChatId} onToggleChat={onToggleChat} />
        </>
      )}
  
      {offlineUsers.length > 0 && !results && (
        <>
          <div className='border-b-[1px] border-gray-300 dark:border-gray-600 mx-4 mt-5'>
            <h2 className='text-xl font-bold text-gray-800 dark:text-gray-200 poppins-bold'>Offline Users</h2>
          </div>
          <OfflineUsers users={offlineUsers} activeChatId={activeChatId} onToggleChat={onToggleChat} />
        </>
      )}

</>
)
}
