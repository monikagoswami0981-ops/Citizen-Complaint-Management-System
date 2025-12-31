"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { motion } from "framer-motion";
import VolunteerComplaintCard from "@/components/VolunteerComplaintCard";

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
}

export default function VolunteerDashboard() {
    const router = useRouter();
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<{ username: string } | null>(null);

    const fetchComplaints = async () => {
        try {
            const response = await api.get("/complaints/");
            setComplaints(response.data);
        } catch (error) {
            console.error("Failed to fetch complaints", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Check auth
        const token = localStorage.getItem("access_token");
        const role = localStorage.getItem("role");

        if (!token || role !== "VOLUNTEER") {
            router.push("/auth");
            return;
        }

        // Mock user info from token or fetch profile if needed. 
        // For now, let's just get the complaints.
        // We could decode token to get username but let's assume valid.

        fetchComplaints();
    }, [router]);

    return (
        <div className="min-h-screen bg-slate-50">
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                >
                    <h2 className="text-2xl font-bold text-slate-800">Assigned Complaints</h2>
                    <p className="text-slate-500">View and manage complaints assigned to your area.</p>
                </motion.div>

                {loading ? (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="mt-4 text-slate-500">Loading assignments...</p>
                    </div>
                ) : complaints.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-slate-100">
                        <p className="text-slate-500 text-lg">Good news! No pending complaints assigned to you.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {complaints.map((complaint) => (
                            <VolunteerComplaintCard
                                key={complaint.id}
                                complaint={complaint}
                                onUpdate={fetchComplaints}
                            />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
