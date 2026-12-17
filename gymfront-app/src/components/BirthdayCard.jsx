// src/components/BirthdayCard.jsx
import React, { useState } from 'react';
import { 
  Cake, 
  Gift, 
  RefreshCw,
  Sparkles,
  MessageCircle
} from 'lucide-react';

const BirthdayCard = ({ 
  birthdays = { members: [], staff: [], all: [], todayCount: 0, totalCount: 0 },
  gymName = '',
  onMemberClick,
  onStaffClick,
  onRefresh,
  loading = false
}) => {
  const [activeTab, setActiveTab] = useState('all');

  const members = birthdays?.members || [];
  const staff = birthdays?.staff || [];
  const all = birthdays?.all || [...members, ...staff].sort((a, b) => a.daysUntil - b.daysUntil);
  const todayCount = birthdays?.todayCount ?? all.filter(b => b.isToday).length;
  const totalCount = birthdays?.totalCount ?? all.length;

  const hasMembers = members.length > 0;
  const hasStaff = staff.length > 0;

  // Filter items based on active tab
  let displayList = all;
  if (activeTab === 'today') {
    displayList = all.filter(b => b.isToday);
  } else if (activeTab === 'members') {
    displayList = members;
  } else if (activeTab === 'staff') {
    displayList = staff;
  }

  // 1. Loading State
  if (loading) {
    return (
      <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
              <Cake className="h-4 w-4" />
            </div>
            <h3 className="font-title text-title-md text-light-on-surface">Birthdays</h3>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 text-light-primary animate-spin" />
        </div>
      </div>
    );
  }

  // 2. Empty State
  if (totalCount === 0) {
    return (
      <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
              <Cake className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">Birthdays</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">Today & next 7 days</p>
            </div>
          </div>
          {onRefresh && (
            <button 
              onClick={onRefresh}
              className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
              title="Refresh"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        
        <div className="text-center py-8 my-auto">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-light-surface-container-low rounded-full mb-3 text-light-primary">
            <Gift className="h-6 w-6" />
          </div>
          <p className="font-title text-title-md text-light-on-surface mb-1">No Birthdays This Week</p>
          <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs mx-auto">No member or staff birthdays in the next 7 days.</p>
        </div>

        <div className="pt-3 border-t border-light-outline-variant">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Automated WhatsApp wishes can be triggered from member profiles.
          </p>
        </div>
      </div>
    );
  }

  // 3. Active Birthday List State
  return (
    <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
              <Cake className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-title text-title-md text-light-on-surface">Birthdays</h3>
                {todayCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                    <Sparkles className="h-3 w-3" />
                    {todayCount} Today!
                  </span>
                )}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {todayCount > 0 
                  ? `${todayCount} celebrating today · ${totalCount} this week`
                  : `${totalCount} upcoming in the next 7 days`
                }
              </p>
            </div>
          </div>

          {onRefresh && (
            <button 
              onClick={onRefresh}
              className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors shrink-0"
              title="Refresh"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Tab Filters */}
        {((hasMembers && hasStaff) || todayCount > 0) && (
          <div className="flex items-center gap-1 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant overflow-x-auto custom-scrollbar">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded font-label text-label-md transition-colors whitespace-nowrap ${
                activeTab === 'all' 
                  ? 'bg-light-primary text-light-on-primary' 
                  : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest'
              }`}
            >
              All ({all.length})
            </button>
            {todayCount > 0 && (
              <button
                onClick={() => setActiveTab('today')}
                className={`px-2.5 py-1 rounded font-label text-label-md transition-colors whitespace-nowrap ${
                  activeTab === 'today' 
                    ? 'bg-light-primary text-light-on-primary' 
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest'
                }`}
              >
                Today ({todayCount})
              </button>
            )}
            {hasMembers && (
              <button
                onClick={() => setActiveTab('members')}
                className={`px-2.5 py-1 rounded font-label text-label-md transition-colors whitespace-nowrap ${
                  activeTab === 'members' 
                    ? 'bg-light-primary text-light-on-primary' 
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest'
                }`}
              >
                Members ({members.length})
              </button>
            )}
            {hasStaff && (
              <button
                onClick={() => setActiveTab('staff')}
                className={`px-2.5 py-1 rounded font-label text-label-md transition-colors whitespace-nowrap ${
                  activeTab === 'staff' 
                    ? 'bg-light-primary text-light-on-primary' 
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest'
                }`}
              >
                Staff ({staff.length})
              </button>
            )}
          </div>
        )}

        {/* Birthday List */}
        <div className="max-h-[420px] overflow-y-auto custom-scrollbar flex-1 flex flex-col gap-3 pr-1">
          {displayList.length === 0 ? (
            <div className="text-center py-8 font-body text-body-sm text-light-on-surface-variant">
              <p>No birthdays found in this filter.</p>
            </div>
          ) : (
            displayList.map((person) => {
              const isMember = person.type === 'member';
              const cleanPhone = (person.phone || '').replace(/[^0-9]/g, '');
              const wishText = encodeURIComponent(
                `Happy Birthday, ${person.name}! Wishing you strength, health, and a wonderful year ahead${gymName ? ` from all of us at ${gymName}` : ''}!`
              );
              const wishUrl = cleanPhone
                ? `https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}?text=${wishText}`
                : null;

              return (
                <div
                  key={`${person.type}-${person.id}`}
                  onClick={() => {
                    if (isMember && onMemberClick) onMemberClick(person.id);
                    else if (!isMember && onStaffClick) onStaffClick(person.id);
                  }}
                  className="group flex flex-col gap-3 p-4 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low/50 transition-colors cursor-pointer"
                >
                  {/* Main Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <img 
                        src={person.avatar} 
                        alt={person.name}
                        className="w-10 h-10 rounded-full border border-light-outline-variant object-cover shrink-0"
                        onError={(e) => {
                          e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(person.name)}&background=${isMember ? '0037B0' : '006A61'}&color=fff&size=64`;
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-label text-label-lg text-light-on-surface truncate group-hover:text-light-primary transition-colors">
                            {person.name}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full font-label text-label-md ${
                            isMember 
                              ? 'bg-light-surface-container-low text-light-primary' 
                              : 'bg-light-secondary-container text-light-on-secondary-container'
                          }`}>
                            {isMember ? 'Member' : (person.position ? `Staff · ${person.position}` : 'Staff')}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums mt-0.5">
                          {person.birthdayDate}
                          {person.isToday ? ' (Today!)' : person.isTomorrow ? ' (Tomorrow)' : ` (${person.daysUntil}d)`}
                          {person.age ? ` · Turning ${person.age}` : ''}
                        </p>
                      </div>
                    </div>

                    {person.isToday && (
                      <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md shrink-0">
                        Today!
                      </span>
                    )}
                  </div>

                  {/* Phone + Send Wish Footer */}
                  {(person.phone || wishUrl) && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {person.phone || ''}
                      </span>
                      {wishUrl && (
                        <a
                          href={wishUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Send Wish
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer note */}
      <div className="pt-3 border-t border-light-outline-variant">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Automated WhatsApp wishes can be triggered from member profiles.
        </p>
      </div>
    </div>
  );
};

export default BirthdayCard;
