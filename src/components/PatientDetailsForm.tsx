import { useState } from "react";
import FaceliftHeader from "./facelift/FaceliftHeader";
import {
  fl,
  flCard,
  flLabel,
  flRequired,
  flField,
  flFieldText,
  flMenu,
  flSecondaryButton,
} from "./facelift/faceliftStyles";
import { color } from "../design-system/tokens";
import iconSearch from "../assets/facelift/rx/search.svg";
import iconChevronDown from "../assets/facelift/rx/chevron-down.svg";
import iconCalendar from "../assets/facelift/rx/calendar.svg";
import { Patient } from "./PatientList";
import PatientSearchDialog from "./PatientSearchDialog";
import DatePicker from "./DatePicker";

interface PatientDetailsFormProps {
  onBack: () => void;
  onPatients: () => void;
  onCreatePatient: (patient: Patient) => void;
}

export default function PatientDetailsForm({ onBack, onPatients, onCreatePatient }: PatientDetailsFormProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [chartNumber, setChartNumber] = useState("");
  const [isPatientSearchOpen, setIsPatientSearchOpen] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGenderMenu, setShowGenderMenu] = useState(false);

  const isCreateEnabled = firstName.trim() !== "" && lastName.trim() !== "";

  const handleCreate = () => {
    const newPatient: Patient = {
      id: Date.now().toString(),
      firstName,
      lastName,
      gender,
      dateOfBirth,
      chartNumber,
    };
    onCreatePatient(newPatient);
  };

  const handleClear = () => {
    setFirstName("");
    setLastName("");
    setGender("");
    setDateOfBirth("");
    setChartNumber("");
  };

  const textInput = (
    label: string,
    value: string,
    onChange: (v: string) => void,
  ) => (
    <label className="flex flex-col min-w-0">
      <span style={flLabel}>{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Placeholder text"
        className="outline-none placeholder:text-[rgba(0,0,0,0.44)]"
        style={{ ...flField({ bordered: false }), ...flFieldText(false), flex: "none" }}
      />
    </label>
  );

  const divider = <div className="w-full h-px shrink-0" style={{ background: fl.borderSubtle }} />;

  return (
    <div
      style={{ fontFamily: fl.font, background: fl.pageBg }}
      className="flex flex-col min-h-screen"
    >
      <FaceliftHeader
        activeStep={0}
        onGoHome={onBack}
        onNavigateToScan={() => {
          // Proceed to scanning once the required fields are filled
          if (isCreateEnabled) handleCreate();
        }}
        hideVariantBadge
      />

      {/* Scrollable content area */}
      <div className="flex-1 overflow-auto px-[56px] pt-[100px] pb-[40px]">
        {/* Form Card */}
        <div className="flex flex-col gap-[24px] px-[24px] py-[20px] w-full" style={flCard}>
          <p className="font-medium" style={{ fontSize: 24, lineHeight: "36px", color: fl.textPrimary }}>
            Patient details
          </p>

          {divider}

          {/* Search + Clear */}
          <div className="flex justify-end gap-[8px]">
            <button
              type="button"
              onClick={() => setIsPatientSearchOpen(true)}
              title="Search patient"
              className="hover:bg-[#f4f4f4] transition-colors"
              style={{ ...flSecondaryButton, width: 60, padding: 12 }}
            >
              <img src={iconSearch} alt="Search patient" width={24} height={24} />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="hover:bg-[#f4f4f4] transition-colors"
              style={{ ...flSecondaryButton, minWidth: 100 }}
            >
              Clear
            </button>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-2 gap-[16px]">
            {textInput("First name", firstName, setFirstName)}
            {textInput("Last name", lastName, setLastName)}

            {/* Gender at birth */}
            <div className="relative flex flex-col min-w-0">
              <span style={flLabel}>
                Gender at birth<span style={flRequired}>*</span>
              </span>
              <button
                type="button"
                onClick={() => setShowGenderMenu((v) => !v)}
                style={{ ...flField({ focused: showGenderMenu }), cursor: "pointer" }}
                aria-haspopup="listbox"
                aria-expanded={showGenderMenu}
              >
                <span style={flFieldText(false)}>
                  {gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : "Select an option"}
                </span>
                <img
                  src={iconChevronDown}
                  alt=""
                  width={24}
                  height={24}
                  className={`shrink-0 transition-transform duration-200 ${showGenderMenu ? "rotate-180" : ""}`}
                />
              </button>
              {showGenderMenu && (
                <>
                  <div className="fixed inset-0 z-[99]" onClick={() => setShowGenderMenu(false)} />
                  <div style={{ ...flMenu, zIndex: 100 }} role="listbox">
                    {(["male", "female"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        role="option"
                        aria-selected={gender === g}
                        onClick={() => {
                          setGender(g);
                          setShowGenderMenu(false);
                        }}
                        className="w-full text-left hover:bg-[#f4f4f4] transition-colors"
                        style={{
                          padding: "14px 16px",
                          fontSize: 18,
                          lineHeight: "28px",
                          color: fl.textPrimary,
                          background: gender === g ? "rgba(0,154,206,0.08)" : undefined,
                        }}
                      >
                        {g === "male" ? "Male" : "Female"}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Date of birth */}
            <div className="relative flex flex-col min-w-0">
              <span style={flLabel}>Date of birth</span>
              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                style={{ ...flField({ focused: showDatePicker, bordered: false }), cursor: "pointer" }}
              >
                <span style={flFieldText(!dateOfBirth)}>
                  {dateOfBirth
                    ? (() => {
                        const [y, m, d] = dateOfBirth.split("-");
                        return `${m}.${d}.${y}`;
                      })()
                    : "mm.dd.yyyy"}
                </span>
                <img src={iconCalendar} alt="" width={24} height={24} className="shrink-0" />
              </button>

              {/* DatePicker dropdown */}
              {showDatePicker && (
                <>
                  {/* Backdrop to close on outside click */}
                  <div
                    className="fixed inset-0 z-[99]"
                    onClick={() => setShowDatePicker(false)}
                  />
                  <div className="absolute top-[100%] mt-[4px] right-0 z-[100] shadow-lg">
                    <DatePicker
                      selectedDate={dateOfBirth ? new Date(dateOfBirth + "T00:00:00") : undefined}
                      onDateChange={(date) => {
                        if (date) {
                          const year = date.getFullYear();
                          const month = String(date.getMonth() + 1).padStart(2, "0");
                          const day = String(date.getDate()).padStart(2, "0");
                          setDateOfBirth(`${year}-${month}-${day}`);
                        } else {
                          setDateOfBirth("");
                        }
                        setShowDatePicker(false);
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            {textInput("Chart number", chartNumber, setChartNumber)}
          </div>

          {divider}

          {/* Next */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCreate}
              disabled={!isCreateEnabled}
              className="flex items-center justify-center transition-colors"
              style={{
                width: 140,
                height: 60,
                borderRadius: 8,
                fontSize: 18,
                lineHeight: "28px",
                background: isCreateEnabled ? color.primary : fl.disabledBg,
                color: isCreateEnabled ? color.textOnPrimary : fl.disabledText,
                cursor: isCreateEnabled ? "pointer" : "not-allowed",
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Patient Search Dialog */}
      <PatientSearchDialog
        isOpen={isPatientSearchOpen}
        onClose={() => setIsPatientSearchOpen(false)}
        onSelectPatient={(patient) => {
          // Map the patient search data to our form fields
          const nameParts = patient.fullName.split(' ');
          setFirstName(nameParts[0] || '');
          setLastName(nameParts.slice(1).join(' ') || '');
          setGender(patient.gender.toLowerCase() as "male" | "female");
          setDateOfBirth(patient.dateOfBirth);
          setChartNumber(patient.chartNumber);
        }}
      />
    </div>
  );
}