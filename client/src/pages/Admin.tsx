/**
 * Módulo Administrativo Mantenedor
 * Gestión del catálogo de perfiles de oferta TI
 * Toda operación pasa por la API de ingesta (tRPC)
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import {
  CheckCircle,
  Edit,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type EstadoPublicacion = "activo" | "oculto" | "borrador";
type TipoRol =
  | "Developer"
  | "Arquitecto"
  | "Ingeniero de Software"
  | "Ingeniero DevOps"
  | "AI Developer"
  | "Data Scientist"
  | "Analista";
type Seniority = "Jr" | "Semi Sr" | "Sr" | "Lead";
type Modalidad = "remoto" | "hibrido" | "presencial";

const ROLES: TipoRol[] = [
  "Developer",
  "Arquitecto",
  "Ingeniero de Software",
  "Ingeniero DevOps",
  "AI Developer",
  "Data Scientist",
  "Analista",
];
const SENIORITIES: Seniority[] = ["Jr", "Semi Sr", "Sr", "Lead"];
const MODALIDADES: Modalidad[] = ["remoto", "hibrido", "presencial"];
const ESTADOS: EstadoPublicacion[] = ["activo", "oculto", "borrador"];

const estadoBadge = (estado: EstadoPublicacion) => {
  const map = {
    activo: "bg-green-100 text-green-800 border-green-200",
    oculto: "bg-gray-100 text-gray-600 border-gray-200",
    borrador: "bg-yellow-100 text-yellow-800 border-yellow-200",
  };
  return map[estado] ?? map.borrador;
};

const estadoLabel = (estado: EstadoPublicacion) => {
  const map = { activo: "Activo", oculto: "Oculto", borrador: "Borrador" };
  return map[estado] ?? estado;
};

interface PerfilForm {
  nombrePerfil: string;
  tipoRol: TipoRol;
  seniority: Seniority;
  modalidad: Modalidad;
  tarifaUfMin: string;
  tarifaUfMax: string;
  descripcionComercial: string;
  industriasObjetivo: string;
  tiempoOnboardingDias: string;
  estadoPublicacion: EstadoPublicacion;
  externalId: string;
}

const defaultForm: PerfilForm = {
  nombrePerfil: "",
  tipoRol: "Developer",
  seniority: "Sr",
  modalidad: "remoto",
  tarifaUfMin: "90",
  tarifaUfMax: "120",
  descripcionComercial: "",
  industriasObjetivo: "",
  tiempoOnboardingDias: "2",
  estadoPublicacion: "borrador",
  externalId: "",
};

export default function Admin() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<"perfiles" | "solicitudes" | "skills">("perfiles");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PerfilForm>(defaultForm);

  const { data: perfiles, isLoading: loadingPerfiles, refetch: refetchPerfiles } = trpc.admin.listarPerfiles.useQuery();
  const { data: solicitudes, isLoading: loadingSolicitudes } = trpc.admin.listarSolicitudes.useQuery();
  const { data: skills, isLoading: loadingSkills } = trpc.admin.listarSkills.useQuery();

  const crearMutation = trpc.ingesta.crearPerfil.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setShowForm(false);
      setForm(defaultForm);
      refetchPerfiles();
    },
    onError: (err) => toast.error(err.message),
  });

  const actualizarMutation = trpc.ingesta.actualizarPerfil.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setShowForm(false);
      setEditingId(null);
      setForm(defaultForm);
      refetchPerfiles();
    },
    onError: (err) => toast.error(err.message),
  });

  const cambiarEstadoMutation = trpc.ingesta.cambiarEstado.useMutation({
    onSuccess: () => {
      toast.success("Estado actualizado");
      refetchPerfiles();
    },
    onError: (err) => toast.error(err.message),
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-8 pb-8 text-center">
            <ShieldCheck className="w-12 h-12 text-orange-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Acceso Restringido</h2>
            <p className="text-gray-600 mb-6">Este módulo es exclusivo para administradores del sistema.</p>
            <Button onClick={() => setLocation("/")} variant="outline">
              Volver al Portal
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(defaultForm);
    setShowForm(true);
  };

  const handleOpenEdit = (p: any) => {
    setEditingId(p.id);
    setForm({
      nombrePerfil: p.nombrePerfil,
      tipoRol: p.tipoRol,
      seniority: p.seniority,
      modalidad: p.modalidad,
      tarifaUfMin: String(p.tarifaUfMin),
      tarifaUfMax: String(p.tarifaUfMax),
      descripcionComercial: p.descripcionComercial ?? "",
      industriasObjetivo: p.industriasObjetivo ?? "",
      tiempoOnboardingDias: String(p.tiempoOnboardingDias),
      estadoPublicacion: p.estadoPublicacion,
      externalId: p.externalId ?? "",
    });
    setShowForm(true);
  };

  const handleSubmit = () => {
    const min = parseFloat(form.tarifaUfMin);
    const max = parseFloat(form.tarifaUfMax);
    if (!form.nombrePerfil || !form.tipoRol || !form.seniority || !form.modalidad) {
      toast.error("Completa los campos obligatorios: nombre, rol, seniority y modalidad");
      return;
    }
    if (isNaN(min) || isNaN(max) || min <= 0 || max <= 0) {
      toast.error("Las tarifas deben ser valores positivos");
      return;
    }
    if (min > max) {
      toast.error("La tarifa mínima no puede ser mayor que la máxima");
      return;
    }

    const payload = {
      nombrePerfil: form.nombrePerfil,
      tipoRol: form.tipoRol,
      seniority: form.seniority,
      modalidad: form.modalidad,
      tarifaUfMin: min,
      tarifaUfMax: max,
      descripcionComercial: form.descripcionComercial || undefined,
      industriasObjetivo: form.industriasObjetivo || undefined,
      tiempoOnboardingDias: parseInt(form.tiempoOnboardingDias) || 2,
      estadoPublicacion: form.estadoPublicacion,
      externalId: form.externalId || undefined,
      origenIngesta: "admin_ui",
    };

    if (editingId) {
      actualizarMutation.mutate({ id: editingId, data: payload });
    } else {
      crearMutation.mutate(payload);
    }
  };

  const isMutating = crearMutation.isPending || actualizarMutation.isPending;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo-st.png" alt="ST Logo" className="h-10 w-auto" />
            <div>
              <h1 className="text-lg font-bold text-gray-900">Mantenedor de Catálogo</h1>
              <p className="text-xs text-gray-500">Portal Staffing IT — Módulo Administrativo</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 hidden sm:block">
              {user?.name ?? user?.email}
            </span>
            <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-xs">Admin</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation("/")}
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Portal</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex gap-6 overflow-x-auto">
          <div className="flex items-center gap-2 text-sm text-gray-600 whitespace-nowrap">
            <Layers className="w-4 h-4 text-orange-500" />
            <span><strong className="text-gray-900">{perfiles?.length ?? 0}</strong> perfiles</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 whitespace-nowrap">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span><strong className="text-gray-900">{perfiles?.filter((p: any) => p.estadoPublicacion === "activo").length ?? 0}</strong> activos</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 whitespace-nowrap">
            <Users className="w-4 h-4 text-blue-500" />
            <span><strong className="text-gray-900">{solicitudes?.length ?? 0}</strong> solicitudes</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 whitespace-nowrap">
            <FileText className="w-4 h-4 text-purple-500" />
            <span><strong className="text-gray-900">{skills?.length ?? 0}</strong> skills</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white rounded-lg p-1 border border-gray-200 w-fit">
          {(["perfiles", "solicitudes", "skills"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all capitalize ${
                activeTab === tab
                  ? "bg-orange-500 text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab === "perfiles" ? "Perfiles de Oferta" : tab === "solicitudes" ? "Solicitudes" : "Skills"}
            </button>
          ))}
        </div>

        {/* ─── TAB: PERFILES ─── */}
        {activeTab === "perfiles" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Catálogo de Perfiles</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchPerfiles()}
                  className="gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Actualizar
                </Button>
                <Button
                  onClick={handleOpenCreate}
                  className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                  size="sm"
                >
                  <Plus className="w-4 h-4" />
                  Nuevo Perfil
                </Button>
              </div>
            </div>

            {loadingPerfiles ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              </div>
            ) : !perfiles?.length ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Layers className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-4">No hay perfiles en el catálogo.</p>
                  <Button onClick={handleOpenCreate} className="bg-orange-500 hover:bg-orange-600 text-white gap-2">
                    <Plus className="w-4 h-4" />
                    Crear primer perfil
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {perfiles.map((p: any) => (
                  <Card key={p.id} className="border border-gray-200 hover:border-orange-200 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="font-semibold text-gray-900 truncate">{p.nombrePerfil}</h3>
                            <Badge className={`text-xs border ${estadoBadge(p.estadoPublicacion)}`}>
                              {estadoLabel(p.estadoPublicacion)}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                            <span className="bg-orange-50 text-orange-700 px-2 py-0.5 rounded text-xs font-medium">{p.tipoRol}</span>
                            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{p.seniority}</span>
                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs">{p.modalidad}</span>
                            <span className="text-gray-600 text-xs">{p.tarifaUfMin}–{p.tarifaUfMax} UF/mes</span>
                            {p.externalId && (
                              <span className="text-gray-400 text-xs font-mono">ID: {p.externalId}</span>
                            )}
                          </div>
                          {p.skills?.length > 0 && (
                            <div className="flex gap-1 mt-2 flex-wrap">
                              {p.skills.slice(0, 5).map((s: any) => (
                                <span key={s.skill.id} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                                  {s.skill.nombreSkill}
                                </span>
                              ))}
                              {p.skills.length > 5 && (
                                <span className="text-gray-400 text-xs">+{p.skills.length - 5}</span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {/* Toggle estado */}
                          {p.estadoPublicacion !== "activo" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => cambiarEstadoMutation.mutate({ id: p.id, estadoPublicacion: "activo" })}
                              className="gap-1 text-green-600 border-green-200 hover:bg-green-50"
                              title="Publicar"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => cambiarEstadoMutation.mutate({ id: p.id, estadoPublicacion: "oculto" })}
                              className="gap-1 text-gray-500 border-gray-200 hover:bg-gray-50"
                              title="Ocultar"
                            >
                              <EyeOff className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(p)}
                            className="gap-1"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB: SOLICITUDES ─── */}
        {activeTab === "solicitudes" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Solicitudes Recibidas</h2>
                <p className="text-sm text-gray-500 mt-0.5">Estado de notificación email y registro CRM por solicitud</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span> Email enviado</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block"></span> Email fallido</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span> CRM pendiente</span>
              </div>
            </div>
            {loadingSolicitudes ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              </div>
            ) : !solicitudes?.length ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No hay solicitudes aún.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {solicitudes.map((s: any) => {
                  const emailEnviado = s.emailNotificacionEnviado;
                  const crmPendiente = s.crmRegistros?.some((c: any) => c.estado === "pendiente");
                  const crmProcesado = s.crmRegistros?.some((c: any) => c.estado === "procesado");
                  return (
                    <Card key={s.id} className="border border-gray-200 hover:border-orange-200 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          {/* Info principal */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="font-semibold text-gray-900">Solicitud #{s.id}</span>
                              <Badge className={`text-xs border ${
                                s.estado === "confirmada" ? "bg-green-100 text-green-800 border-green-200" :
                                s.estado === "en_proceso" ? "bg-blue-100 text-blue-800 border-blue-200" :
                                s.estado === "cancelada" ? "bg-red-100 text-red-800 border-red-200" :
                                "bg-yellow-100 text-yellow-800 border-yellow-200"
                              }`}>
                                {s.estado}
                              </Badge>
                              {/* Badge Email */}
                              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
                                emailEnviado
                                  ? "bg-green-50 text-green-700 border-green-200"
                                  : "bg-red-50 text-red-600 border-red-200"
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  emailEnviado ? "bg-green-500" : "bg-red-400"
                                }`}></span>
                                {emailEnviado ? "Email enviado" : "Email pendiente"}
                              </span>
                              {/* Badge CRM */}
                              {s.crmRegistros?.length > 0 && (
                                <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
                                  crmProcesado
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    crmProcesado ? "bg-green-500" : "bg-blue-400"
                                  }`}></span>
                                  CRM {crmProcesado ? "procesado" : "pendiente"}
                                </span>
                              )}
                            </div>
                            {/* Contacto */}
                            {(s.nombreContacto || s.empresa) && (
                              <p className="text-sm text-gray-700 font-medium">
                                {s.nombreContacto}{s.empresa ? ` — ${s.empresa}` : ""}
                              </p>
                            )}
                            {s.emailContacto && (
                              <p className="text-sm text-gray-500">{s.emailContacto}</p>
                            )}
                            {s.descripcionProyecto && (
                              <p className="text-sm text-gray-600 mt-1 italic line-clamp-2">"{s.descripcionProyecto}"</p>
                            )}
                            {/* Items de la solicitud */}
                            {s.items?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {s.items.map((item: any, idx: number) => (
                                  <span key={idx} className="bg-orange-50 text-orange-700 text-xs px-2 py-0.5 rounded-full border border-orange-100">
                                    {item.tipoRol} {item.seniority} · {item.duracionMeses}m · {item.tarifaUfAplicada} UF
                                  </span>
                                ))}
                              </div>
                            )}
                            <p className="text-xs text-gray-400 mt-1.5">
                              {new Date(s.createdAt).toLocaleString("es-CL")}
                            </p>
                          </div>
                          {/* Totales */}
                          {s.items?.length > 0 && (
                            <div className="flex-shrink-0 text-right">
                              <p className="text-xs text-gray-400">Total estimado</p>
                              <p className="text-sm font-semibold text-gray-900">
                                {s.items.reduce((acc: number, item: any) => acc + (Number(item.tarifaUfAplicada) || 0) * (item.duracionMeses || 1), 0).toFixed(0)} UF
                              </p>
                              <p className="text-xs text-gray-400">{s.items.length} perfil{s.items.length !== 1 ? "es" : ""}</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB: SKILLS ─── */}
        {activeTab === "skills" && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Catálogo de Skills</h2>
            {loadingSkills ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              </div>
            ) : !skills?.length ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No hay skills registrados. Usa la API de ingesta para cargar skills.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                {skills.map((s: any) => (
                  <div key={s.id} className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                    <p className="text-sm font-medium text-gray-900 truncate">{s.nombreSkill}</p>
                    <p className="text-xs text-gray-500 mt-1">{s.categoria}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── DIALOG: FORMULARIO PERFIL ─── */}
      <Dialog open={showForm} onOpenChange={(open) => { if (!open) { setShowForm(false); setEditingId(null); setForm(defaultForm); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editingId ? "Editar Perfil de Oferta" : "Nuevo Perfil de Oferta"}
            </DialogTitle>
            <p className="text-sm text-gray-500">
              Esta operación usa la API de ingesta. Los cambios se reflejan en el portal de forma inmediata al publicar.
            </p>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Nombre */}
            <div>
              <Label htmlFor="nombrePerfil" className="text-sm font-medium">
                Nombre del Perfil <span className="text-red-500">*</span>
              </Label>
              <Input
                id="nombrePerfil"
                value={form.nombrePerfil}
                onChange={(e) => setForm({ ...form, nombrePerfil: e.target.value })}
                placeholder="Ej: Developer Full Stack Sr"
                className="mt-1"
              />
            </div>

            {/* Rol + Seniority */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Rol <span className="text-red-500">*</span></Label>
                <Select value={form.tipoRol} onValueChange={(v) => setForm({ ...form, tipoRol: v as TipoRol })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Seniority <span className="text-red-500">*</span></Label>
                <Select value={form.seniority} onValueChange={(v) => setForm({ ...form, seniority: v as Seniority })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SENIORITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Modalidad + Contrato */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Modalidad <span className="text-red-500">*</span></Label>
                <Select value={form.modalidad} onValueChange={(v) => setForm({ ...form, modalidad: v as Modalidad })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODALIDADES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Estado Publicación</Label>
                <Select value={form.estadoPublicacion} onValueChange={(v) => setForm({ ...form, estadoPublicacion: v as EstadoPublicacion })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS.map((e) => <SelectItem key={e} value={e}>{estadoLabel(e)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Tarifas */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tarifaMin" className="text-sm font-medium">
                  Tarifa UF Mínima <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="tarifaMin"
                  type="number"
                  min="1"
                  value={form.tarifaUfMin}
                  onChange={(e) => setForm({ ...form, tarifaUfMin: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="tarifaMax" className="text-sm font-medium">
                  Tarifa UF Máxima <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="tarifaMax"
                  type="number"
                  min="1"
                  value={form.tarifaUfMax}
                  onChange={(e) => setForm({ ...form, tarifaUfMax: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>

            {/* Onboarding + External ID */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="onboarding" className="text-sm font-medium">Días de Onboarding</Label>
                <Input
                  id="onboarding"
                  type="number"
                  min="1"
                  value={form.tiempoOnboardingDias}
                  onChange={(e) => setForm({ ...form, tiempoOnboardingDias: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="externalId" className="text-sm font-medium">External ID (opcional)</Label>
                <Input
                  id="externalId"
                  value={form.externalId}
                  onChange={(e) => setForm({ ...form, externalId: e.target.value })}
                  placeholder="Ej: DEV-SR-001"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Industrias */}
            <div>
              <Label htmlFor="industrias" className="text-sm font-medium">Industrias Objetivo</Label>
              <Input
                id="industrias"
                value={form.industriasObjetivo}
                onChange={(e) => setForm({ ...form, industriasObjetivo: e.target.value })}
                placeholder="Ej: fintech, retail, manufactura"
                className="mt-1"
              />
            </div>

            {/* Descripción */}
            <div>
              <Label htmlFor="descripcion" className="text-sm font-medium">Descripción Comercial</Label>
              <Textarea
                id="descripcion"
                value={form.descripcionComercial}
                onChange={(e) => setForm({ ...form, descripcionComercial: e.target.value })}
                placeholder="Describe el perfil orientado al cliente..."
                rows={3}
                className="mt-1"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <Button
                onClick={handleSubmit}
                disabled={isMutating}
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white gap-2"
              >
                {isMutating && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingId ? "Guardar Cambios" : "Crear Perfil"}
              </Button>
              <Button
                variant="outline"
                onClick={() => { setShowForm(false); setEditingId(null); setForm(defaultForm); }}
                disabled={isMutating}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
