
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AuthPage from "../features/auth/pages/AuthPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import Landing from "../features/landing/pages/landing";
import HomePage from "../features/dashboard/pages/HomePage";
import MainLayout from "../components/layouts/MainLayout";

import UsersPage from "../features/users/pages/UsersPage";
import UserDetailPage from "../features/users/pages/UserDetailPage";
import CreateEditUserPage from "../features/users/pages/CreateEditUserPage";

import PetsPage from "../features/pets/pages/PetsPage";
import CreateEditPetPage from "../features/pets/pages/CreateEditPetPage";
import PetDetailPage from "../features/pets/pages/PetDetailPage";

import RequireAdmin from "../components/auth/RequireAdmin";
import RequireStaff from "../components/auth/RequireStaff";
import RequireVet from "../components/auth/RequireVet";
import ClientsPage from "../features/clients/pages/ClientsPage";
import ClientDetailPage from "../features/clients/pages/ClientDetailPage";
import CreateEditClientPage from "../features/clients/pages/CreateEditClientPage";
import RequireAuth from "../components/auth/RequireAuth";
import { AuthSessionProvider } from "../components/auth/AuthSessionProvider";
import ClinicalAlertsPage from "../features/clinical/pages/ClinicalAlertsPage";
import CreateEditAttentionPage from "../features/clinical/pages/CreateEditAttentionPage";
import VeterinarianAgendaPage from "../features/agenda/pages/VeterinarianAgendaPage";
import SpecialtiesPage from "../features/specialties/pages/SpecialtiesPage";
import SchedulesPage from "../features/agenda/pages/SchedulesPage";

import RequireClient from "../features/agenda/auth/RequireClient";

import {
  AdminAppointmentsPage,
  AdminSchedulesPage,
  ClientAppointmentsPage,
  NewAppointmentPage,
} from "../features/agenda";

function AppRouter() {
  return (
    <BrowserRouter>
      <AuthSessionProvider>
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/login" element={<AuthPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<MainLayout />}>
            <Route path="/inicio" element={<HomePage />} />

            {/* Turnos para clientes */}
            <Route element={<RequireClient />}>
              <Route
                path="/turnos"
                element={<ClientAppointmentsPage />}
              />
              <Route
                path="/turnos/nuevo"
                element={<NewAppointmentPage />}
              />
            </Route>

            {/* Administración de usuarios, turnos y horarios */}
            <Route element={<RequireAdmin />}>
              <Route path="/usuarios" element={<UsersPage />} />
              <Route
                path="/usuarios/nuevo"
                element={<CreateEditUserPage />}
              />
              <Route
                path="/usuarios/:id/editar"
                element={<CreateEditUserPage />}
              />
              <Route
                path="/usuarios/:id"
                element={<UserDetailPage />}
              />

              <Route
                path="/admin/turnos"
                element={<AdminAppointmentsPage />}
              />
              <Route path="/admin/turnos/nuevo" element={<NewAppointmentPage adminMode />} />
              <Route path="/especialidades" element={<SpecialtiesPage />} />
              <Route path="/horarios" element={<SchedulesPage />} />
              <Route
                path="/admin/horarios"
                element={<AdminSchedulesPage />}
              />
            </Route>

            {/* Gestión de clientes */}
            <Route element={<RequireStaff />}>
              <Route path="/clientes" element={<ClientsPage />} />
              <Route
                path="/clientes/nuevo"
                element={<CreateEditClientPage />}
              />
              <Route
                path="/clientes/:id/editar"
                element={<CreateEditClientPage />}
              />
              <Route
                path="/clientes/:id"
                element={<ClientDetailPage />}
              />
            </Route>
            <Route element={<RequireVet />}>
              <Route path="/agenda" element={<VeterinarianAgendaPage />} />
              <Route path="/atenciones/nueva" element={<CreateEditAttentionPage />} />
              <Route path="/atenciones/:id/editar" element={<CreateEditAttentionPage />} />
            </Route>
            <Route path="/mascotas" element={<PetsPage />} />
            <Route path="/mascotas/nueva" element={<CreateEditPetPage />} />
            <Route path="/mascotas/:id/editar" element={<CreateEditPetPage />} />
            <Route path="/mascotas/:id" element={<PetDetailPage />} />
            <Route path="/alertas" element={<ClinicalAlertsPage />} />

          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </AuthSessionProvider>
    </BrowserRouter>
  );
}

export default AppRouter;
