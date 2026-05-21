import type {
  DraftContextInput,
  DraftFarmDetails,
  ProducerType,
  ProductionSystem,
  RespondentType,
  Species,
} from "../lib/schema";

interface ContextPanelProps {
  context: DraftContextInput;
  evaluationName: string;
  farmDetails: DraftFarmDetails;
  completedFields: number;
  totalFields: number;
  onChange: (context: DraftContextInput) => void;
  onEvaluationNameChange: (value: string) => void;
  onFarmDetailsChange: (farmDetails: DraftFarmDetails) => void;
}

const producerOptions: Array<{ value: ProducerType; label: string }> = [
  { value: "pequeno", label: "Pequeño productor" },
  { value: "mediano_grande", label: "Mediano o grande productor" },
];

const respondentOptions: Array<{ value: RespondentType; label: string }> = [
  { value: "productor", label: "Productor o responsable del predio" },
  { value: "administrador", label: "Administrador o encargado" },
  { value: "medico_veterinario", label: "Médico veterinario" },
  { value: "tecnico", label: "Técnico o profesional de campo" },
  { value: "otro", label: "Otro perfil" },
];

const productionOptions: Array<{ value: ProductionSystem; label: string }> = [
  { value: "lecheria", label: "Lechería" },
  { value: "carne", label: "Carne" },
  { value: "doble_proposito", label: "Doble propósito" },
];

const speciesOptions: Array<{ value: Species; label: string }> = [
  { value: "bovino", label: "Bovino" },
  { value: "bufalino", label: "Bufalino" },
];

function fieldStatusClass(value: string | number | "") {
  return typeof value === "number"
    ? value > 0
      ? "field-status-ok"
      : "field-status-pending"
    : value
      ? "field-status-ok"
      : "field-status-pending";
}

function fieldStatusLabel(value: string | number | "") {
  return typeof value === "number"
    ? value > 0
      ? "Completo"
      : "Obligatorio"
    : value
      ? "Completo"
      : "Obligatorio";
}

function buildMapsUrl(latitude: string, longitude: string) {
  const lat = latitude.trim();
  const lng = longitude.trim();
  if (lat && lng) {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return "https://www.google.com/maps";
}

export function ContextPanel({
  context,
  evaluationName,
  farmDetails,
  completedFields,
  totalFields,
  onChange,
  onEvaluationNameChange,
  onFarmDetailsChange,
}: ContextPanelProps) {
  const updateLocation = (
    field: keyof DraftFarmDetails["location"],
    value: string,
  ) => {
    onFarmDetailsChange({
      ...farmDetails,
      location: {
        ...farmDetails.location,
        [field]: value,
      },
    });
  };

  const updateAgeGroup = (
    field: keyof DraftFarmDetails["ageGroups"],
    value: string,
  ) => {
    const numeric = value === "" ? "" : Math.max(0, Number(value));
    onFarmDetailsChange({
      ...farmDetails,
      ageGroups: {
        ...farmDetails.ageGroups,
        [field]: Number.isNaN(Number(value)) ? "" : (numeric as number | ""),
      },
    });
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      alert(
        "Tu navegador no soporta geolocalización o no se otorgaron permisos.",
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onFarmDetailsChange({
          ...farmDetails,
          location: {
            ...farmDetails.location,
            latitude: position.coords.latitude.toFixed(6),
            longitude: position.coords.longitude.toFixed(6),
          },
        });
      },
      (error) => {
        alert(
          `No fue posible obtener la ubicación: ${error.message || "permiso denegado."}`,
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <article className="card">
      <h2>Inicio de la evaluación</h2>
      <p className="muted">
        Completa la información general requerida para registrar una nueva evaluación
        del predio o finca.
      </p>

      <div className="progress-header">
        <div className="progress-header-row">
          <strong>Datos requeridos</strong>
          <span>
            {completedFields}/{totalFields} completos
          </span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <span
            className="progress-fill"
            style={{ width: `${(completedFields / totalFields) * 100}%` }}
          />
        </div>
      </div>

      <h3 className="form-section-title">Identificación de la evaluación</h3>
      <div className="form-grid">
        <label className="required-field">
          <span className="field-label-row">
            <span>
              Nombre de la evaluación <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(evaluationName.trim())}>
              {fieldStatusLabel(evaluationName.trim())}
            </small>
          </span>
          <input
            type="text"
            value={evaluationName}
            onChange={(event) => onEvaluationNameChange(event.target.value)}
            placeholder="Ej. Finca El Roble - visita 1"
          />
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Nombre de la finca <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.farmName.trim())}>
              {fieldStatusLabel(farmDetails.farmName.trim())}
            </small>
          </span>
          <input
            type="text"
            value={farmDetails.farmName}
            onChange={(event) =>
              onFarmDetailsChange({ ...farmDetails, farmName: event.target.value })
            }
            placeholder="Ej. Finca El Roble"
          />
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Evaluador técnico <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.evaluatorName.trim())}>
              {fieldStatusLabel(farmDetails.evaluatorName.trim())}
            </small>
          </span>
          <input
            type="text"
            value={farmDetails.evaluatorName}
            onChange={(event) =>
              onFarmDetailsChange({
                ...farmDetails,
                evaluatorName: event.target.value,
              })
            }
            placeholder="Nombre del evaluador técnico responsable"
          />
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Fecha y hora de evaluación <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.evaluationDateTime)}>
              {fieldStatusLabel(farmDetails.evaluationDateTime)}
            </small>
          </span>
          <input
            type="datetime-local"
            value={farmDetails.evaluationDateTime}
            onChange={(event) =>
              onFarmDetailsChange({
                ...farmDetails,
                evaluationDateTime: event.target.value,
              })
            }
          />
        </label>
      </div>

      <h3 className="form-section-title">Quién responde</h3>
      <div className="form-grid">
        <label className="required-field">
          <span className="field-label-row">
            <span>
              Tipo de respondiente <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(context.respondentType)}>
              {fieldStatusLabel(context.respondentType)}
            </small>
          </span>
          <select
            value={context.respondentType}
            onChange={(event) =>
              onChange({
                ...context,
                respondentType: event.target.value as RespondentType,
              })
            }
          >
            <option value="">Selecciona quién responde</option>
            {respondentOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Nombre de quién responde <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.respondentName.trim())}>
              {fieldStatusLabel(farmDetails.respondentName.trim())}
            </small>
          </span>
          <input
            type="text"
            value={farmDetails.respondentName}
            onChange={(event) =>
              onFarmDetailsChange({
                ...farmDetails,
                respondentName: event.target.value,
              })
            }
            placeholder="Nombre completo de quien responde"
          />
        </label>
      </div>

      <h3 className="form-section-title">Características productivas</h3>
      <div className="form-grid">
        <label className="required-field">
          <span className="field-label-row">
            <span>
              Tipo de productor <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(context.producerType)}>
              {fieldStatusLabel(context.producerType)}
            </small>
          </span>
          <select
            value={context.producerType}
            onChange={(event) =>
              onChange({
                ...context,
                producerType: event.target.value as ProducerType,
              })
            }
          >
            <option value="">Selecciona el tipo de productor</option>
            {producerOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Sistema productivo <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(context.productionSystem)}>
              {fieldStatusLabel(context.productionSystem)}
            </small>
          </span>
          <select
            value={context.productionSystem}
            onChange={(event) =>
              onChange({
                ...context,
                productionSystem: event.target.value as ProductionSystem,
              })
            }
          >
            <option value="">Selecciona el sistema productivo</option>
            {productionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Especie <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(context.species)}>
              {fieldStatusLabel(context.species)}
            </small>
          </span>
          <select
            value={context.species}
            onChange={(event) =>
              onChange({
                ...context,
                species: event.target.value as Species,
              })
            }
          >
            <option value="">Selecciona la especie</option>
            {speciesOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <h3 className="form-section-title">Ubicación del predio</h3>
      <p className="muted">
        Ingresa la ubicación administrativa y, si dispones, las coordenadas para
        abrir la finca en Google Maps.
      </p>
      <div className="form-grid">
        <label className="required-field">
          <span className="field-label-row">
            <span>
              Departamento <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.location.department.trim())}>
              {fieldStatusLabel(farmDetails.location.department.trim())}
            </small>
          </span>
          <input
            type="text"
            value={farmDetails.location.department}
            onChange={(event) => updateLocation("department", event.target.value)}
            placeholder="Ej. Antioquia"
          />
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Municipio <span className="required-indicator">*</span>
            </span>
            <small
              className={fieldStatusClass(farmDetails.location.municipality.trim())}
            >
              {fieldStatusLabel(farmDetails.location.municipality.trim())}
            </small>
          </span>
          <input
            type="text"
            value={farmDetails.location.municipality}
            onChange={(event) => updateLocation("municipality", event.target.value)}
            placeholder="Ej. Rionegro"
          />
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Vereda <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.location.vereda.trim())}>
              {fieldStatusLabel(farmDetails.location.vereda.trim())}
            </small>
          </span>
          <input
            type="text"
            value={farmDetails.location.vereda}
            onChange={(event) => updateLocation("vereda", event.target.value)}
            placeholder="Ej. La Mosquita"
          />
        </label>

        <label>
          <span className="field-label-row">
            <span>Latitud</span>
            <small className="muted">Opcional</small>
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={farmDetails.location.latitude}
            onChange={(event) => updateLocation("latitude", event.target.value)}
            placeholder="Ej. 6.155123"
          />
        </label>

        <label>
          <span className="field-label-row">
            <span>Longitud</span>
            <small className="muted">Opcional</small>
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={farmDetails.location.longitude}
            onChange={(event) => updateLocation("longitude", event.target.value)}
            placeholder="Ej. -75.388010"
          />
        </label>
      </div>

      <div className="button-row">
        <button type="button" onClick={handleUseCurrentLocation}>
          Usar mi ubicación actual
        </button>
        <a
          className="button-link"
          href={buildMapsUrl(
            farmDetails.location.latitude,
            farmDetails.location.longitude,
          )}
          target="_blank"
          rel="noreferrer"
        >
          Abrir en Google Maps
        </a>
      </div>

      <h3 className="form-section-title">Datos productivos de la finca</h3>
      <div className="form-grid">
        <label className="required-field">
          <span className="field-label-row">
            <span>
              Área de la finca (hectáreas) <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.areaHectares)}>
              {fieldStatusLabel(farmDetails.areaHectares)}
            </small>
          </span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={farmDetails.areaHectares}
            onChange={(event) => {
              const raw = event.target.value;
              onFarmDetailsChange({
                ...farmDetails,
                areaHectares: raw === "" ? "" : Math.max(0, Number(raw)),
              });
            }}
            placeholder="Ej. 35.5"
          />
        </label>

        <label className="required-field">
          <span className="field-label-row">
            <span>
              Cantidad total de animales <span className="required-indicator">*</span>
            </span>
            <small className={fieldStatusClass(farmDetails.totalAnimals)}>
              {fieldStatusLabel(farmDetails.totalAnimals)}
            </small>
          </span>
          <input
            type="number"
            min={0}
            step="1"
            value={farmDetails.totalAnimals}
            onChange={(event) => {
              const raw = event.target.value;
              onFarmDetailsChange({
                ...farmDetails,
                totalAnimals:
                  raw === "" ? "" : Math.max(0, Math.floor(Number(raw))),
              });
            }}
            placeholder="Ej. 120"
          />
        </label>
      </div>

      <h4 className="form-subsection-title">Animales por grupo etario</h4>
      <p className="muted">
        Indica cuántos animales hay en cada grupo etario presente en la finca.
      </p>
      <div className="form-grid age-grid">
        <label>
          <span className="field-label-row">
            <span>Cría</span>
          </span>
          <input
            type="number"
            min={0}
            step="1"
            value={farmDetails.ageGroups.cria}
            onChange={(event) => updateAgeGroup("cria", event.target.value)}
            placeholder="0"
          />
        </label>
        <label>
          <span className="field-label-row">
            <span>Levante</span>
          </span>
          <input
            type="number"
            min={0}
            step="1"
            value={farmDetails.ageGroups.levante}
            onChange={(event) => updateAgeGroup("levante", event.target.value)}
            placeholder="0"
          />
        </label>
        <label>
          <span className="field-label-row">
            <span>Engorde</span>
          </span>
          <input
            type="number"
            min={0}
            step="1"
            value={farmDetails.ageGroups.engorde}
            onChange={(event) => updateAgeGroup("engorde", event.target.value)}
            placeholder="0"
          />
        </label>
      </div>
    </article>
  );
}
