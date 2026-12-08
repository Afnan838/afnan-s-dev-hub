import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  LogOut, LayoutDashboard, FolderKanban, Zap, FileText, MessageSquare, Award,
  Plus, Trash2, Edit2, X, Check, Loader2, Eye, EyeOff, ArrowLeft, Menu, Mail, Star, Send, ExternalLink,
} from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import emailjs from "@emailjs/browser";

type Tab = "overview" | "projects" | "skills" | "certifications" | "blog" | "messages";

// Reusable inline delete button with two-step confirmation to prevent accidental deletes
const ConfirmDeleteButton = ({
  onConfirm,
  isPending,
}: {
  onConfirm: () => void;
  isPending?: boolean;
}) => {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="destructive"
          disabled={isPending}
          onClick={() => {
            onConfirm();
            setConfirming(false);
          }}
        >
          {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Delete"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      className="text-destructive hover:bg-destructive/10"
      onClick={() => setConfirming(true)}
      title="Delete"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </Button>
  );
};

const AdminDashboard = () => {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Redirect unauthenticated users immediately
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  const { data: messages } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () =>
      (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })).data,
    enabled: !!user && isAdmin,
  });

  const unreadCount = messages?.filter((m) => !m.read).length ?? 0;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="card-elevated p-8 text-center max-w-md">
          <h2 className="font-display text-xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground text-sm mb-6">You don't have admin privileges.</p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => navigate("/portfolio")}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Portfolio
            </Button>
            <Button variant="ghost" onClick={signOut}>
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "skills", label: "Skills", icon: Zap },
    { id: "certifications", label: "Certifications", icon: Award },
    { id: "blog", label: "Blog", icon: FileText },
    { id: "messages", label: "Messages", icon: MessageSquare, badge: unreadCount },
  ];

  return (
    <div className="min-h-screen bg-background relative">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-card border-b border-border z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
            <LayoutDashboard className="w-4 h-4 text-primary" />
          </div>
          <span className="font-display font-bold text-foreground">Admin</span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-primary text-primary-foreground">
              {unreadCount} new
            </span>
          )}
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-foreground">
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 bottom-0 w-64 bg-card border-r border-border p-6 flex flex-col z-50 transition-transform duration-300 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
              <LayoutDashboard className="w-4 h-4 text-primary" />
            </div>
            <span className="font-display font-bold text-foreground">Admin Panel</span>
          </div>
          <button className="md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <nav className="space-y-1 flex-1 overflow-y-auto">
          {tabs.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === id
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4" />
                {label}
              </span>
              {badge !== undefined && badge > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-primary text-primary-foreground">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="space-y-2 pt-4 border-t border-border mt-auto">
          <button
            onClick={() => navigate("/portfolio")}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> View Portfolio
          </button>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="md:ml-64 p-4 md:p-8 pt-20 md:pt-8 min-h-screen overflow-x-hidden">
        {activeTab === "overview" && <OverviewTab onSelectTab={setActiveTab} />}
        {activeTab === "projects" && <ProjectsTab />}
        {activeTab === "skills" && <SkillsTab />}
        {activeTab === "certifications" && <CertificationsTab />}
        {activeTab === "blog" && <BlogTab />}
        {activeTab === "messages" && <MessagesTab />}
      </div>
    </div>
  );
};

// Overview
const OverviewTab = ({ onSelectTab }: { onSelectTab: (tab: Tab) => void }) => {
  const { data: projects } = useQuery({ queryKey: ["admin-projects"], queryFn: async () => (await supabase.from("projects").select("*")).data });
  const { data: skills } = useQuery({ queryKey: ["admin-skills"], queryFn: async () => (await supabase.from("skills").select("*")).data });
  const { data: certifications } = useQuery({ queryKey: ["admin-certifications"], queryFn: async () => (await supabase.from("certifications").select("*")).data });
  const { data: blogs } = useQuery({ queryKey: ["admin-blogs"], queryFn: async () => (await supabase.from("blog_posts").select("*")).data });
  const { data: messages } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })).data,
  });

  const unreadCount = messages?.filter((m) => !m.read).length ?? 0;

  const stats: { label: string; count: number; icon: typeof LayoutDashboard; tab: Tab; extra?: string }[] = [
    { label: "Projects", count: projects?.length ?? 0, icon: FolderKanban, tab: "projects" },
    { label: "Skills", count: skills?.length ?? 0, icon: Zap, tab: "skills" },
    { label: "Certifications", count: certifications?.length ?? 0, icon: Award, tab: "certifications" },
    { label: "Blog Posts", count: blogs?.length ?? 0, icon: FileText, tab: "blog" },
    {
      label: "Messages",
      count: messages?.length ?? 0,
      icon: MessageSquare,
      tab: "messages",
      extra: unreadCount > 0 ? `${unreadCount} unread` : undefined,
    },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-foreground mb-8">Dashboard</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {stats.map(({ label, count, icon: Icon, tab, extra }) => (
          <motion.button
            key={label}
            type="button"
            onClick={() => onSelectTab(tab)}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-elevated p-6 text-left hover:border-primary/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">{label}</span>
              <Icon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-display font-bold text-foreground">{count}</div>
              {extra && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                  {extra}
                </span>
              )}
            </div>
          </motion.button>
        ))}
      </div>
      <div className="mt-8 card-elevated p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-lg text-foreground">Recent Messages</h2>
          <Button variant="ghost" size="sm" onClick={() => onSelectTab("messages")}>
            View all →
          </Button>
        </div>
        {messages && messages.length > 0 ? (
          <div className="space-y-3">
            {messages.slice(0, 5).map((msg) => (
              <div key={msg.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  {!msg.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                  <span className="text-sm font-medium text-foreground">{msg.name}</span>
                  <span className="text-xs text-muted-foreground truncate">{msg.subject}</span>
                </div>
                <span className="text-xs text-muted-foreground shrink-0 ml-2">
                  {new Date(msg.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No messages yet.</p>
        )}
      </div>
    </div>
  );
};

// Projects Tab
const ProjectsTab = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Full Stack",
    tags: "",
    live_url: "",
    github_url: "",
    image_url: "",
    featured: false,
  });

  const { data: projects, isLoading } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: async () => (await supabase.from("projects").select("*").order("display_order")).data,
  });

  const invalidateProjects = () => {
    qc.invalidateQueries({ queryKey: ["admin-projects"] });
    qc.invalidateQueries({ queryKey: ["public-projects"] });
  };

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").insert({
        title: form.title,
        description: form.description,
        category: form.category,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        live_url: form.live_url || null,
        github_url: form.github_url || null,
        image_url: form.image_url || null,
        featured: form.featured,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateProjects();
      setShowForm(false);
      setForm({ title: "", description: "", category: "Full Stack", tags: "", live_url: "", github_url: "", image_url: "", featured: false });
      toast({ title: "Project added!" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateProjects();
      toast({ title: "Project deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold text-foreground">Projects</h1>
        <Button onClick={() => setShowForm(!showForm)} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> Add Project
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="card-elevated p-6 mb-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-secondary border-border" />
            <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-secondary border-border" />
          </div>
          <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary border-border" />
          <Input placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="bg-secondary border-border" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input placeholder="Live URL" value={form.live_url} onChange={(e) => setForm({ ...form, live_url: e.target.value })} className="bg-secondary border-border" />
            <Input placeholder="GitHub URL" value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4 items-center">
            <Input placeholder="Image URL (optional)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="bg-secondary border-border" />
            <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="rounded border-border"
              />
              Mark as Featured Project
            </label>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => addMutation.mutate()} disabled={!form.title || addMutation.isPending} className="bg-primary text-primary-foreground">
              {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Save</>}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}><X className="w-4 h-4 mr-1" /> Cancel</Button>
          </div>
        </motion.div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-3">
          {projects?.map((p) => (
            <div key={p.id} className="card-elevated p-4">
              {editing === p.id ? (
                <EditProjectForm
                  project={p}
                  onCancel={() => setEditing(null)}
                  onSaved={() => {
                    setEditing(null);
                    invalidateProjects();
                    toast({ title: "Project updated!" });
                  }}
                />
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-semibold text-foreground">{p.title}</h3>
                      {p.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-full bg-primary/10 text-primary">
                          <Star className="w-3 h-3 fill-primary" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{p.category} · {(p.tags ?? []).join(", ")}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => setEditing(p.id)} title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <ConfirmDeleteButton onConfirm={() => deleteMutation.mutate(p.id)} isPending={deleteMutation.isPending} />
                  </div>
                </div>
              )}
            </div>
          ))}
          {(!projects || projects.length === 0) && <p className="text-muted-foreground text-sm py-8 text-center">No projects yet. Add your first one!</p>}
        </div>
      )}
    </div>
  );
};

type ProjectRow = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[] | null;
  live_url: string | null;
  github_url: string | null;
  image_url: string | null;
  featured: boolean | null;
};

const EditProjectForm = ({ project, onCancel, onSaved }: { project: ProjectRow; onCancel: () => void; onSaved: () => void }) => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    title: project.title,
    description: project.description ?? "",
    category: project.category ?? "",
    tags: (project.tags ?? []).join(", "),
    live_url: project.live_url ?? "",
    github_url: project.github_url ?? "",
    image_url: project.image_url ?? "",
    featured: !!project.featured,
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").update({
        title: form.title,
        description: form.description,
        category: form.category,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        live_url: form.live_url || null,
        github_url: form.github_url || null,
        image_url: form.image_url || null,
        featured: form.featured,
      }).eq("id", project.id);
      if (error) throw error;
    },
    onSuccess: onSaved,
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-secondary border-border" />
        <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-secondary border-border" />
      </div>
      <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary border-border" rows={3} />
      <Input placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="bg-secondary border-border" />
      <div className="grid sm:grid-cols-2 gap-3">
        <Input placeholder="Live URL" value={form.live_url} onChange={(e) => setForm({ ...form, live_url: e.target.value })} className="bg-secondary border-border" />
        <Input placeholder="GitHub URL" value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} className="bg-secondary border-border" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3 items-center">
        <Input placeholder="Image URL (optional)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="bg-secondary border-border" />
        <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            className="rounded border-border"
          />
          Featured Project
        </label>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => updateMutation.mutate()} disabled={!form.title || updateMutation.isPending} className="bg-primary text-primary-foreground">
          {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Update</>}
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}><X className="w-4 h-4 mr-1" /> Cancel</Button>
      </div>
    </div>
  );
};

// Skills Tab
const SkillsTab = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingSkill, setEditingSkill] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", level: "80", category: "Frontend" });

  const { data: skills, isLoading } = useQuery({
    queryKey: ["admin-skills"],
    queryFn: async () => (await supabase.from("skills").select("*").order("category").order("display_order")).data,
  });

  const invalidateSkills = () => {
    qc.invalidateQueries({ queryKey: ["admin-skills"] });
    qc.invalidateQueries({ queryKey: ["public-skills"] });
  };

  const clampLevel = (val: string) => Math.max(0, Math.min(100, parseInt(val, 10) || 0));

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("skills").insert({
        name: form.name,
        level: clampLevel(form.level),
        category: form.category || "General",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateSkills();
      setShowForm(false);
      setForm({ name: "", level: "80", category: "Frontend" });
      toast({ title: "Skill added!" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("skills").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateSkills();
      toast({ title: "Skill deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const grouped = skills?.reduce((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {} as Record<string, Tables<"skills">[]>);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold text-foreground">Skills</h1>
        <Button onClick={() => setShowForm(!showForm)} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> Add Skill
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="card-elevated p-6 mb-6 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <Input placeholder="Skill name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-secondary border-border" />
            <Input placeholder="Level (0-100)" type="number" min="0" max="100" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className="bg-secondary border-border" />
            <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div className="flex gap-2">
            <Button onClick={() => addMutation.mutate()} disabled={!form.name || addMutation.isPending} className="bg-primary text-primary-foreground">
              {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Save</>}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}><X className="w-4 h-4 mr-1" /> Cancel</Button>
          </div>
        </motion.div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : grouped && Object.keys(grouped).length > 0 ? (
        Object.entries(grouped).map(([cat, items]) => (
          <div key={cat} className="mb-6">
            <h3 className="font-display font-semibold text-foreground mb-3">{cat}</h3>
            <div className="space-y-2">
              {items.map((s) => (
                <div key={s.id} className="card-elevated p-3">
                  {editingSkill === s.id ? (
                    <EditSkillForm
                      skill={s}
                      onCancel={() => setEditingSkill(null)}
                      onSaved={() => {
                        setEditingSkill(null);
                        invalidateSkills();
                        toast({ title: "Skill updated!" });
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <span className="text-sm text-foreground font-medium w-40 truncate">{s.name}</span>
                        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${s.level}%`, backgroundImage: "var(--gradient-primary)" }} />
                        </div>
                        <span className="text-xs text-primary font-medium w-10 text-right">{s.level}%</span>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" variant="outline" onClick={() => setEditingSkill(s.id)} title="Edit">
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <ConfirmDeleteButton onConfirm={() => deleteMutation.mutate(s.id)} isPending={deleteMutation.isPending} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      ) : (
        <p className="text-muted-foreground text-sm py-8 text-center">No skills yet.</p>
      )}
    </div>
  );
};

const EditSkillForm = ({ skill, onCancel, onSaved }: { skill: Tables<"skills">; onCancel: () => void; onSaved: () => void }) => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: skill.name,
    level: String(skill.level),
    category: skill.category,
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const level = Math.max(0, Math.min(100, parseInt(form.level, 10) || 0));
      const { error } = await supabase.from("skills").update({
        name: form.name,
        level,
        category: form.category || "General",
      }).eq("id", skill.id);
      if (error) throw error;
    },
    onSuccess: onSaved,
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-3 gap-3">
        <Input placeholder="Skill name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-secondary border-border" />
        <Input placeholder="Level (0-100)" type="number" min="0" max="100" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className="bg-secondary border-border" />
        <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-secondary border-border" />
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => updateMutation.mutate()} disabled={!form.name || updateMutation.isPending} className="bg-primary text-primary-foreground">
          {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Update</>}
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}><X className="w-4 h-4 mr-1" /> Cancel</Button>
      </div>
    </div>
  );
};

// Blog Tab
const BlogTab = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", slug: "", content: "", excerpt: "" });

  const { data: posts, isLoading } = useQuery({
    queryKey: ["admin-blogs"],
    queryFn: async () => (await supabase.from("blog_posts").select("*").order("created_at", { ascending: false })).data,
  });

  const invalidateBlogs = () => {
    qc.invalidateQueries({ queryKey: ["admin-blogs"] });
    qc.invalidateQueries({ queryKey: ["public-blogs"] });
  };

  const addMutation = useMutation({
    mutationFn: async () => {
      const slug = form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const { error } = await supabase.from("blog_posts").insert({
        title: form.title,
        slug,
        content: form.content,
        excerpt: form.excerpt,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateBlogs();
      setShowForm(false);
      setForm({ title: "", slug: "", content: "", excerpt: "" });
      toast({ title: "Blog post created!" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const togglePublish = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase.from("blog_posts").update({
        published: !published,
        published_at: !published ? new Date().toISOString() : null,
      }).eq("id", id);
      if (error) throw error;
      return !published;
    },
    onSuccess: (nowPublished) => {
      invalidateBlogs();
      toast({ title: nowPublished ? "Post published!" : "Post moved to drafts" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("blog_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateBlogs();
      toast({ title: "Blog post deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold text-foreground">Blog Posts</h1>
        <Button onClick={() => setShowForm(!showForm)} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> New Post
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="card-elevated p-6 mb-6 space-y-4">
          <Input placeholder="Post title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-secondary border-border" />
          <Input placeholder="Slug (auto-generated if empty)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="bg-secondary border-border" />
          <Input placeholder="Excerpt" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="bg-secondary border-border" />
          <Textarea placeholder="Content (Markdown)" rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="bg-secondary border-border font-mono text-sm" />
          <div className="flex gap-2">
            <Button onClick={() => addMutation.mutate()} disabled={!form.title || addMutation.isPending} className="bg-primary text-primary-foreground">
              {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Draft"}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </motion.div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-3">
          {posts?.map((post) => (
            <div key={post.id} className="card-elevated p-4">
              {editingPost === post.id ? (
                <EditBlogForm
                  post={post}
                  onCancel={() => setEditingPost(null)}
                  onSaved={() => {
                    setEditingPost(null);
                    invalidateBlogs();
                    toast({ title: "Blog post updated!" });
                  }}
                />
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-semibold text-foreground">{post.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${post.published ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
                        {post.published ? "Published" : "Draft"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">/blog/{post.slug}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => togglePublish.mutate({ id: post.id, published: !!post.published })}
                      title={post.published ? "Unpublish" : "Publish"}
                    >
                      {post.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingPost(post.id)} title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <ConfirmDeleteButton onConfirm={() => deleteMutation.mutate(post.id)} isPending={deleteMutation.isPending} />
                  </div>
                </div>
              )}
            </div>
          ))}
          {(!posts || posts.length === 0) && <p className="text-muted-foreground text-sm py-8 text-center">No blog posts yet.</p>}
        </div>
      )}
    </div>
  );
};

const EditBlogForm = ({ post, onCancel, onSaved }: { post: Tables<"blog_posts">; onCancel: () => void; onSaved: () => void }) => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    content: post.content ?? "",
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const slug = form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const { error } = await supabase.from("blog_posts").update({
        title: form.title,
        slug,
        excerpt: form.excerpt || null,
        content: form.content || null,
      }).eq("id", post.id);
      if (error) throw error;
    },
    onSuccess: onSaved,
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-3">
      <Input placeholder="Post title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-secondary border-border" />
      <Input placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="bg-secondary border-border" />
      <Input placeholder="Excerpt" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="bg-secondary border-border" />
      <Textarea placeholder="Content (Markdown)" rows={8} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="bg-secondary border-border font-mono text-sm" />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => updateMutation.mutate()} disabled={!form.title || updateMutation.isPending} className="bg-primary text-primary-foreground">
          {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Update</>}
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}><X className="w-4 h-4 mr-1" /> Cancel</Button>
      </div>
    </div>
  );
};

// Certifications Tab
const CertificationsTab = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingCert, setEditingCert] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", issuer: "", issue_date: "", expiry_date: "", credential_id: "", credential_url: "" });

  const { data: certifications, isLoading } = useQuery({
    queryKey: ["admin-certifications"],
    queryFn: async () => (await supabase.from("certifications").select("*").order("issue_date", { ascending: false })).data,
  });

  const invalidateCertifications = () => {
    qc.invalidateQueries({ queryKey: ["admin-certifications"] });
    qc.invalidateQueries({ queryKey: ["public-certifications"] });
  };

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("certifications").insert({
        name: form.name,
        issuer: form.issuer,
        issue_date: form.issue_date,
        expiry_date: form.expiry_date || null,
        credential_id: form.credential_id || null,
        credential_url: form.credential_url || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateCertifications();
      setShowForm(false);
      setForm({ name: "", issuer: "", issue_date: "", expiry_date: "", credential_id: "", credential_url: "" });
      toast({ title: "Certification added!" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("certifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateCertifications();
      toast({ title: "Certification deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold text-foreground">Certifications</h1>
        <Button onClick={() => setShowForm(!showForm)} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> Add Certification
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="card-elevated p-6 mb-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input placeholder="Certification name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-secondary border-border" />
            <Input placeholder="Issuer" value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} className="bg-secondary border-border" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Issue Date</label>
              <Input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} className="bg-secondary border-border" />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Expiry Date (optional)</label>
              <Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} className="bg-secondary border-border" />
            </div>
          </div>
          <Input placeholder="Credential ID (optional)" value={form.credential_id} onChange={(e) => setForm({ ...form, credential_id: e.target.value })} className="bg-secondary border-border" />
          <Input placeholder="Credential URL (optional)" value={form.credential_url} onChange={(e) => setForm({ ...form, credential_url: e.target.value })} className="bg-secondary border-border" />
          <div className="flex gap-2">
            <Button onClick={() => addMutation.mutate()} disabled={!form.name || !form.issuer || !form.issue_date || addMutation.isPending} className="bg-primary text-primary-foreground">
              {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Save</>}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}><X className="w-4 h-4 mr-1" /> Cancel</Button>
          </div>
        </motion.div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-3">
          {certifications?.map((cert) => (
            <div key={cert.id} className="card-elevated p-4">
              {editingCert === cert.id ? (
                <EditCertForm
                  cert={cert}
                  onCancel={() => setEditingCert(null)}
                  onSaved={() => {
                    setEditingCert(null);
                    invalidateCertifications();
                    toast({ title: "Certification updated!" });
                  }}
                />
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-foreground">{cert.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {cert.issuer} · {new Date(cert.issue_date).toLocaleDateString()}
                      {cert.expiry_date && ` - ${new Date(cert.expiry_date).toLocaleDateString()}`}
                    </p>
                    {cert.credential_url && (
                      <a href={cert.credential_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-1 inline-block">
                        View Credential →
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => setEditingCert(cert.id)} title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <ConfirmDeleteButton onConfirm={() => deleteMutation.mutate(cert.id)} isPending={deleteMutation.isPending} />
                  </div>
                </div>
              )}
            </div>
          ))}
          {(!certifications || certifications.length === 0) && <p className="text-muted-foreground text-sm py-8 text-center">No certifications yet. Add your first one!</p>}
        </div>
      )}
    </div>
  );
};

type CertRow = {
  id: string;
  name: string;
  issuer: string;
  issue_date: string;
  expiry_date: string | null;
  credential_id: string | null;
  credential_url: string | null;
};

const EditCertForm = ({ cert, onCancel, onSaved }: { cert: CertRow; onCancel: () => void; onSaved: () => void }) => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: cert.name,
    issuer: cert.issuer,
    issue_date: cert.issue_date,
    expiry_date: cert.expiry_date ?? "",
    credential_id: cert.credential_id ?? "",
    credential_url: cert.credential_url ?? "",
  });
  const updateMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("certifications").update({
        name: form.name,
        issuer: form.issuer,
        issue_date: form.issue_date,
        expiry_date: form.expiry_date || null,
        credential_id: form.credential_id || null,
        credential_url: form.credential_url || null,
      }).eq("id", cert.id);
      if (error) throw error;
    },
    onSuccess: onSaved,
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });
  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <Input placeholder="Certification name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-secondary border-border" />
        <Input placeholder="Issuer" value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} className="bg-secondary border-border" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="text-xs text-muted-foreground mb-1 block">Issue Date</label><Input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} className="bg-secondary border-border" /></div>
        <div><label className="text-xs text-muted-foreground mb-1 block">Expiry Date</label><Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} className="bg-secondary border-border" /></div>
      </div>
      <Input placeholder="Credential ID" value={form.credential_id} onChange={(e) => setForm({ ...form, credential_id: e.target.value })} className="bg-secondary border-border" />
      <Input placeholder="Credential URL" value={form.credential_url} onChange={(e) => setForm({ ...form, credential_url: e.target.value })} className="bg-secondary border-border" />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => updateMutation.mutate()} disabled={!form.name || updateMutation.isPending} className="bg-primary text-primary-foreground">
          {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Update</>}
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}><X className="w-4 h-4 mr-1" /> Cancel</Button>
      </div>
    </div>
  );
};

// Messages Tab
const MessagesTab = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);

  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const replyTemplateId = import.meta.env.VITE_EMAILJS_CONFIRM_TEMPLATE_ID || import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  const hasEmailJs = !!(serviceId && replyTemplateId && publicKey);

  const { data: messages, isLoading } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })).data,
  });

  const openReplyBox = (msg: Tables<"contact_messages">) => {
    if (replyingId === msg.id) {
      setReplyingId(null);
      return;
    }
    setReplyingId(msg.id);
    setReplyBody(`Hi ${msg.name},\n\nThank you for reaching out regarding "${msg.subject}". `);
  };

  const sendEmailReply = async (msg: Tables<"contact_messages">) => {
    if (!hasEmailJs) {
      // Fall back to user's email client via mailto link
      const mailtoUrl = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(replyBody)}`;
      window.location.href = mailtoUrl;
      if (!msg.read) markRead.mutate({ id: msg.id, read: false });
      setReplyingId(null);
      return;
    }

    try {
      setSendingId(msg.id);
      emailjs.init(publicKey);

      await emailjs.send(serviceId, replyTemplateId, {
        to_email: msg.email,
        to_name: msg.name,
        subject: `Re: ${msg.subject}`,
        message: replyBody,
      });

      toast({ title: "Reply sent!", description: `Email sent to ${msg.email}` });
      if (!msg.read) markRead.mutate({ id: msg.id, read: false });
      setReplyingId(null);
    } catch (error) {
      console.error("Email error:", error);
      toast({
        title: "EmailJS send failed",
        description: "Opening your email client instead.",
        variant: "destructive",
      });
      const mailtoUrl = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(replyBody)}`;
      window.location.href = mailtoUrl;
    } finally {
      setSendingId(null);
    }
  };

  const markRead = useMutation({
    mutationFn: async ({ id, read }: { id: string; read: boolean }) => {
      const { error } = await supabase.from("contact_messages").update({ read: !read }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-messages"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contact_messages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-messages"] });
      toast({ title: "Message deleted" });
    },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="font-display text-3xl font-bold text-foreground">Messages</h1>
        <span className={`text-xs px-3 py-1 rounded-full border ${hasEmailJs ? "bg-primary/10 text-primary border-primary/30" : "bg-secondary text-muted-foreground border-border"}`}>
          {hasEmailJs ? "EmailJS Active" : "Mailto Reply Mode (EmailJS keys optional)"}
        </span>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-4">
          {messages?.map((msg) => (
            <div key={msg.id} className={`card-elevated p-5 ${!msg.read ? "border-l-2 border-l-primary" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-semibold text-foreground">{msg.name}</h3>
                    {!msg.read && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <a href={`mailto:${msg.email}`} className="hover:text-primary underline-offset-2 hover:underline">
                      {msg.email}
                    </a>{" "}
                    · {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-primary hover:bg-primary/10"
                    onClick={() => openReplyBox(msg)}
                  >
                    <Mail className="w-3.5 h-3.5 mr-1" /> Reply
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markRead.mutate({ id: msg.id, read: !!msg.read })}
                    title={msg.read ? "Mark as unread" : "Mark as read"}
                  >
                    {msg.read ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </Button>
                  <ConfirmDeleteButton onConfirm={() => deleteMutation.mutate(msg.id)} isPending={deleteMutation.isPending} />
                </div>
              </div>
              <p className="text-sm font-medium text-foreground mb-1">{msg.subject}</p>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{msg.message}</p>

              {replyingId === msg.id && (
                <div className="mt-4 pt-4 border-t border-border space-y-3">
                  <Textarea
                    rows={4}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write your reply..."
                    className="bg-secondary border-border text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    {hasEmailJs && (
                      <Button
                        size="sm"
                        disabled={!replyBody.trim() || sendingId === msg.id}
                        onClick={() => sendEmailReply(msg)}
                        className="bg-primary text-primary-foreground"
                      >
                        {sendingId === msg.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                        ) : (
                          <Send className="w-3.5 h-3.5 mr-1" />
                        )}
                        Send Email
                      </Button>
                    )}
                    <Button size="sm" variant={hasEmailJs ? "outline" : "default"} asChild>
                      <a
                        href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(replyBody)}`}
                        onClick={() => {
                          if (!msg.read) markRead.mutate({ id: msg.id, read: false });
                        }}
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open in Email Client
                      </a>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setReplyingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {(!messages || messages.length === 0) && <p className="text-muted-foreground text-sm py-8 text-center">No messages yet.</p>}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
