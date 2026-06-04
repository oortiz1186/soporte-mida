"use client";

type Advisor = {
  id: string;
  name: string;
  email?: string | null;
  role?: string | null;
  active?: boolean | null;
};

type AdvisorsManagerProps = {
  advisors: Advisor[];
  onToggleActive: (advisor: Advisor) => void;
  onNewAdvisor: () => void;
  onEditAdvisor: (advisor: Advisor) => void;
  onResetPassword: (advisor: Advisor) => void;
  userRole?: string;
};

export default function AdvisorsManager({
  advisors,
  onToggleActive,
  onNewAdvisor,
  onEditAdvisor,
  onResetPassword,
  userRole,
}: AdvisorsManagerProps) {
  return (
    <div className="bg-white rounded-xl shadow p-4 md:p-6 border border-gray-200">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#0F41A6]">
            Administración de asesores
          </h2>
          <p className="text-sm text-gray-500">
            Consulta y administra los asesores registrados.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewAdvisor}
          className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg font-semibold transition"
        >
          Nuevo asesor
        </button>
      </div>

      {advisors.length === 0 ? (
        <div className="text-center text-gray-500 py-10">
          No hay asesores registrados.
        </div>
      ) : (
        <>
          {/* Vista móvil */}
          <div className="md:hidden space-y-4">
            {advisors.map((advisor) => (
              <div
                key={advisor.id}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-[#0F41A6]">{advisor.name}</h3>
                    <p className="text-sm text-gray-500 break-all">
                      {advisor.email || "Sin correo"}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      advisor.active === false
                        ? "bg-red-50 text-red-600"
                        : "bg-green-50 text-green-600"
                    }`}
                  >
                    {advisor.active === false ? "Inactivo" : "Activo"}
                  </span>
                </div>

                <div className="mt-3">
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-[#0540F2] text-xs font-semibold">
                    {advisor.role || "soporte"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => onEditAdvisor(advisor)}
                    className="w-full px-3 py-2 rounded-lg bg-blue-50 text-[#0540F2] text-xs font-semibold"
                  >
                    Editar
                  </button>

                  {userRole === "admin" && (
                    <button
                      type="button"
                      onClick={() => onResetPassword(advisor)}
                      className="w-full px-3 py-2 rounded-lg bg-yellow-50 text-yellow-700 text-xs font-semibold"
                    >
                      Reset Password
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleActive(advisor)}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-semibold ${
                      advisor.active === false
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {advisor.active === false ? "Activar" : "Desactivar"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Vista escritorio */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-left text-gray-600">
                  <th className="p-3 font-semibold">Nombre</th>
                  <th className="p-3 font-semibold">Correo</th>
                  <th className="p-3 font-semibold">Rol</th>
                  <th className="p-3 font-semibold">Estado</th>
                  <th className="p-3 font-semibold">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {advisors.map((advisor) => (
                  <tr
                    key={advisor.id}
                    className="border-b last:border-b-0 hover:bg-gray-50"
                  >
                    <td className="p-3 font-semibold text-[#0F41A6]">
                      {advisor.name}
                    </td>

                    <td className="p-3 text-gray-600">
                      {advisor.email || "Sin correo"}
                    </td>

                    <td className="p-3">
                      <span className="px-3 py-1 rounded-full bg-blue-50 text-[#0540F2] text-xs font-semibold">
                        {advisor.role || "soporte"}
                      </span>
                    </td>

                    <td className="p-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          advisor.active === false
                            ? "bg-red-50 text-red-600"
                            : "bg-green-50 text-green-600"
                        }`}
                      >
                        {advisor.active === false ? "Inactivo" : "Activo"}
                      </span>
                    </td>

                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onEditAdvisor(advisor)}
                          className="px-3 py-2 rounded-lg bg-blue-50 text-[#0540F2] hover:bg-blue-100 text-xs font-semibold transition"
                        >
                          Editar
                        </button>

                        {userRole === "admin" && (
                          <button
                            type="button"
                            onClick={() => onResetPassword(advisor)}
                            className="px-3 py-2 rounded-lg bg-yellow-50 text-yellow-700 hover:bg-yellow-100 text-xs font-semibold transition"
                          >
                            Reset Password
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleActive(advisor)}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                            advisor.active === false
                              ? "bg-green-50 text-green-700 hover:bg-green-100"
                              : "bg-red-50 text-red-700 hover:bg-red-100"
                          }`}
                        >
                          {advisor.active === false ? "Activar" : "Desactivar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
