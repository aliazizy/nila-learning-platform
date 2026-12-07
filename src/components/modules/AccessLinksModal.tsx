import { FC, useState, useEffect, FormEvent } from 'react';
import { LearningModule, ModuleAccessLink, LinkAccessMode } from '../../types/moduleManagement';
import { X, Link2, Copy, Check, ShieldAlert, Plus, Ban, AlertTriangle, Clock } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AccessLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  module: LearningModule;
  sessionToken?: string | null;
}

export const AccessLinksModal: FC<AccessLinksModalProps> = ({
  isOpen,
  onClose,
  module,
  sessionToken,
}) => {
  const [links, setLinks] = useState<ModuleAccessLink[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Creation form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [accessMode, setAccessMode] = useState<LinkAccessMode>('authenticated_users');
  const [expiresInDays, setExpiresInDays] = useState(14);
  const [maximumUses, setMaximumUses] = useState<string>('50');
  const [newlyCreatedUrl, setNewlyCreatedUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchLinks = async () => {
    if (!sessionToken || !module) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/modules/${module.id}/access-links`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setLinks(data.links || []);
      }
    } catch (err) {
      console.error('Failed to load links:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchLinks();
      setNewlyCreatedUrl(null);
      setShowCreateForm(false);
      setStatusMessage(null);
    }
  }, [isOpen, module, sessionToken]);

  if (!isOpen) return null;

  const handleCreateLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;

    try {
      const res = await fetch(`/api/v1/modules/${module.id}/access-links`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          accessMode,
          expiresInDays: Number(expiresInDays),
          maximumUses: maximumUses ? Number(maximumUses) : undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const fullUrl = `${window.location.origin}${data.shortUrl}`;
        setNewlyCreatedUrl(fullUrl);
        setShowCreateForm(false);
        setStatusMessage('Access link generated successfully.');
        confetti({ particleCount: 30, spread: 45 });
        await fetchLinks();
      }
    } catch (err) {
      console.error('Failed to generate link:', err);
    }
  };

  const handleRevokeLink = async (linkId: string) => {
    if (!sessionToken) return;
    if (!confirm('Are you sure you want to immediately revoke this access link?')) return;

    try {
      const res = await fetch(`/api/v1/modules/${module.id}/access-links/${linkId}/revoke`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        setStatusMessage('Access link revoked.');
        await fetchLinks();
      }
    } catch (err) {
      console.error('Failed to revoke link:', err);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden my-6">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gray-900 text-white">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-gray-900">Expiring Short-Link Access</h2>
              <p className="text-xs text-gray-500 font-medium line-clamp-1">{module.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:text-gray-700 transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Newly created token banner */}
        {newlyCreatedUrl && (
          <div className="p-5 bg-emerald-50 border-b border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>New Access Link Created</span>
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold">Secret token hashed in database</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={newlyCreatedUrl}
                className="flex-1 px-3.5 py-2 rounded-xl border border-emerald-300 bg-white text-xs font-mono select-all text-emerald-950 font-bold"
              />
              <button
                onClick={() => copyToClipboard(newlyCreatedUrl, 'newly_created')}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                {copiedId === 'newly_created' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId === 'newly_created' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[11px] text-emerald-800 font-medium">
              Copy this link now. To protect student privacy and access security, the raw authentication token cannot be retrieved again.
            </p>
          </div>
        )}

        {statusMessage && !newlyCreatedUrl && (
          <div className="p-3 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-700 px-6">
            {statusMessage}
          </div>
        )}

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Creation Form */}
          {showCreateForm ? (
            <form onSubmit={handleCreateLink} className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h3 className="text-sm font-black text-gray-900">Create Expiring Short Link</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="text-xs font-bold text-gray-500 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Access Mode</label>
                  <select
                    value={accessMode}
                    onChange={(e: any) => setAccessMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                  >
                    <option value="authenticated_users">Authenticated Nila Users</option>
                    <option value="public_anonymous">Public Anonymous (Safe Material Only)</option>
                    <option value="assigned_learners_only">Assigned Learners Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Expiry Duration</label>
                  <select
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                  >
                    <option value={7}>7 Days (1 Week)</option>
                    <option value={14}>14 Days (2 Weeks)</option>
                    <option value={30}>30 Days (1 Month)</option>
                    <option value={60}>60 Days (2 Months)</option>
                    <option value={90}>90 Days (1 Term - Max)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Maximum Uses Limit (Optional)</label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={maximumUses}
                  onChange={(e) => setMaximumUses(e.target.value)}
                  placeholder="e.g. 30 (Leave blank for unlimited)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 font-bold text-xs hover:bg-gray-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition cursor-pointer shadow"
                >
                  Generate Token & Link
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-gray-900">Active Access Links</h3>
                <p className="text-xs text-gray-500">Links expire automatically and can be revoked immediately.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Link</span>
              </button>
            </div>
          )}

          {/* Links list */}
          <div className="space-y-3">
            {links.length === 0 ? (
              <div className="p-8 text-center bg-gray-50 rounded-2xl border border-gray-200 text-xs text-gray-500 font-medium">
                No access links have been created for this module yet. Click &quot;Create New Link&quot; to generate an expiring token.
              </div>
            ) : (
              links.map((link) => {
                const isRevoked = Boolean(link.revokedAt);
                const isExpired = new Date(link.expiresAt).getTime() <= Date.now();
                const isExhausted = Boolean(link.maximumUses && link.useCount >= link.maximumUses);
                const isExpiringSoon = !isRevoked && !isExpired && new Date(link.expiresAt).getTime() - Date.now() < 7 * 86400000;

                const linkUrl = `${window.location.origin}/m/${link.shortCode}`;

                return (
                  <div
                    key={link.id}
                    className={`p-4 rounded-2xl border transition ${
                      isRevoked || isExpired
                        ? 'bg-gray-50 border-gray-200 opacity-60'
                        : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-gray-900 bg-gray-100 px-2 py-1 rounded-lg">
                          /m/{link.shortCode}
                        </span>
                        
                        {isRevoked && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-800">
                            Revoked
                          </span>
                        )}
                        {!isRevoked && isExpired && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-gray-200 text-gray-700">
                            Expired
                          </span>
                        )}
                        {!isRevoked && !isExpired && isExhausted && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800">
                            Exhausted
                          </span>
                        )}
                        {!isRevoked && !isExpired && !isExhausted && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                            Active
                          </span>
                        )}
                        {isExpiringSoon && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Expiring soon</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isRevoked && !isExpired && (
                          <>
                            <button
                              onClick={() => copyToClipboard(link.shortCode, link.id)}
                              className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-1 transition cursor-pointer"
                              title="Full secret URL was revealed once upon generation. Copying short code."
                            >
                              {copiedId === link.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedId === link.id ? 'Copied Code' : 'Copy Short Code'}</span>
                            </button>

                            <button
                              onClick={() => handleRevokeLink(link.id)}
                              className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 flex items-center gap-1 transition cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Revoke</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-gray-500 pt-2 border-t border-gray-100 font-medium">
                      <div>
                        Mode: <strong className="text-gray-800">{link.accessMode.replace(/_/g, ' ')}</strong>
                      </div>
                      <div>
                        Uses: <strong className="text-gray-800">{link.useCount} {link.maximumUses ? `/ ${link.maximumUses}` : ''}</strong>
                      </div>
                      <div>
                        Created: <strong className="text-gray-800">{new Date(link.createdAt).toLocaleDateString()}</strong>
                      </div>
                      <div>
                        Expires: <strong className="text-gray-800">{new Date(link.expiresAt).toLocaleDateString()}</strong>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
