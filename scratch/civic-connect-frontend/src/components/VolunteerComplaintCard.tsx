"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/api";

interface Complaint {
    id: number;
    title: string;
    description: string;
    status: string;
    created_username: string;
    created_at: string;
    location: string | null;
    image: string | null;
    area: string | null;
    rating?: number;
    feedback?: string;
}

interface VolunteerComplaintCardProps {
    complaint: Complaint;
    onUpdate: () => void;
}

export default function VolunteerComplaintCard({ complaint, onUpdate }: VolunteerComplaintCardProps) {
    const [isResolveOpen, setIsResolveOpen] = useState(false);
    const [isRejectOpen, setIsRejectOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Resolve Form State
    const [proofImage, setProofImage] = useState<File | null>(null);
    const [remarks, setRemarks] = useState("");

    // Reject Form State
    const [rejectReason, setRejectReason] = useState("");

    const handleResolve = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!proofImage) {
            alert("Please upload proof image");
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append("status", "RESOLVED");
        formData.append("volunteer_remarks", remarks);
        formData.append("volunteer_proof", proofImage);

        try {
            await api.patch(`/complaints/${complaint.id}/`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            setIsResolveOpen(false);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to resolve complaint");
        } finally {
            setLoading(false);
        }
    };

    const handleReject = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!rejectReason) {
            alert("Please provide a reason");
            return;
        }

        setLoading(true);
        try {
            await api.patch(`/complaints/${complaint.id}/`, {
                status: "WAITING_ADMIN_APPROVAL", // Or REJECTED depending on workflow. User said "reject ... until admin approve"
                rejection_reason: rejectReason,
            });
            setIsRejectOpen(false);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to reject complaint");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-xl shadow-md border border-slate-100 flex flex-col gap-4"
            >
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">{complaint.title}</h3>
                        <p className="text-sm text-slate-500">By {complaint.created_username} • {new Date(complaint.created_at).toLocaleDateString()}</p>
                        {complaint.area && <span className="inline-block bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded mt-1">Area: {complaint.area}</span>}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${complaint.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                        complaint.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                            complaint.status === 'RESOLVED' ? 'bg-green-100 text-green-700' :
                                complaint.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                    'bg-slate-100 text-slate-700'
                        }`}>
                        {complaint.status.replace(/_/g, " ")}
                    </span>
                </div>

                <p className="text-slate-600 line-clamp-3">{complaint.description}</p>
                {complaint.location && <p className="text-sm text-slate-500">📍 {complaint.location}</p>}

                {complaint.image && (
                    <img src={complaint.image} alt="Complaint" className="w-full h-48 object-cover rounded-lg mt-2" />
                )}

                {/* User Feedback Section */}
                {complaint.status === 'RESOLVED' && (complaint.rating || complaint.feedback) && (
                    <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-3 mt-2">
                        <p className="text-xs font-bold text-yellow-800 uppercase mb-1">User Feedback</p>
                        <div className="flex items-center gap-1 mb-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <span key={i} className={`text-lg leading-none ${i < (complaint.rating || 0) ? "text-yellow-500" : "text-gray-300"}`}>★</span>
                            ))}
                            <span className="text-xs text-yellow-700 font-medium ml-1">({complaint.rating || 0}/5)</span>
                        </div>
                        {complaint.feedback && (
                            <p className="text-sm text-yellow-900 italic">"{complaint.feedback}"</p>
                        )}
                    </div>
                )}

                <div className="flex gap-3 mt-auto pt-4">
                    <button
                        onClick={() => setIsResolveOpen(true)}
                        className="flex-1 bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 transition"
                    >
                        Resolve
                    </button>
                    <button
                        onClick={() => setIsRejectOpen(true)}
                        className="flex-1 bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700 transition"
                    >
                        Reject
                    </button>
                </div>
            </motion.div>

            {/* Resolve Modal */}
            <AnimatePresence>
                {isResolveOpen && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md"
                        >
                            <h3 className="text-lg font-bold mb-4">Resolve Complaint</h3>
                            <form onSubmit={handleResolve} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Proof Image</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => setProofImage(e.target.files?.[0] || null)}
                                        className="w-full border rounded p-2"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Remarks</label>
                                    <textarea
                                        value={remarks}
                                        onChange={(e) => setRemarks(e.target.value)}
                                        className="w-full border rounded p-2 h-24"
                                        placeholder="Add any remarks..."
                                    />
                                </div>
                                <div className="flex gap-3 justify-end">
                                    <button type="button" onClick={() => setIsResolveOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded">Cancel</button>
                                    <button type="submit" disabled={loading} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50">
                                        {loading ? "Submitting..." : "Submit Resolution"}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Reject Modal */}
            <AnimatePresence>
                {isRejectOpen && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md"
                        >
                            <h3 className="text-lg font-bold mb-4">Reject Complaint</h3>
                            <p className="text-sm text-slate-500 mb-4">This will be sent to admin for approval.</p>
                            <form onSubmit={handleReject} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Reason for Rejection</label>
                                    <textarea
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                        className="w-full border rounded p-2 h-24"
                                        placeholder="Explain why you are rejecting this..."
                                        required
                                    />
                                </div>
                                <div className="flex gap-3 justify-end">
                                    <button type="button" onClick={() => setIsRejectOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded">Cancel</button>
                                    <button type="submit" disabled={loading} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50">
                                        {loading ? "Submitting..." : "Submit Rejection"}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
