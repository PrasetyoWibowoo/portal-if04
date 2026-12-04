"use client";

import React, { useState } from "react";

const MANUAL_OPTION = "__manual__";

interface CourseSelectFieldProps {
    id: string;
    label?: string;
    courses: string[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

/**
 * Input mata kuliah terpadu untuk form admin:
 * otomatis menampilkan daftar mata kuliah yang sudah terdaftar,
 * serta opsi "Mata kuliah lain (input manual)" untuk mengetik manual.
 */
export function CourseSelectField({
    id,
    label = "Mata Kuliah *",
    courses,
    value,
    onChange,
    placeholder = "Contoh: Pemrograman Web Lanjut",
}: CourseSelectFieldProps) {
    const isValueInList = value !== "" && courses.includes(value);
    const [manualSelected, setManualSelected] = useState<boolean>(
        () => courses.length === 0 || (value !== "" && !isValueInList)
    );

    const selectValue = manualSelected
        ? MANUAL_OPTION
        : isValueInList
            ? value
            : "";

    const handleSelectChange = (next: string) => {
        if (next === MANUAL_OPTION) {
            setManualSelected(true);
            if (isValueInList) {
                onChange("");
            }
            return;
        }
        setManualSelected(false);
        onChange(next);
    };

    if (courses.length === 0) {
        return (
            <div>
                <label
                    htmlFor={id}
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                >
                    {label}
                </label>
                <input
                    id={id}
                    type="text"
                    required
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                />
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div>
                <label
                    htmlFor={id}
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                >
                    {label}
                </label>
                <select
                    id={id}
                    required={!manualSelected}
                    value={selectValue}
                    onChange={(e) => handleSelectChange(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                >
                    <option value="">Pilih mata kuliah...</option>
                    {courses.map((course) => (
                        <option key={course} value={course}>
                            {course}
                        </option>
                    ))}
                    <option value={MANUAL_OPTION}>
                        + Mata kuliah lain (input manual)
                    </option>
                </select>
            </div>

            {manualSelected && (
                <div>
                    <label
                        htmlFor={`${id}-manual`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                        Nama Mata Kuliah Baru *
                    </label>
                    <input
                        id={`${id}-manual`}
                        type="text"
                        required
                        autoFocus
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                    />
                </div>
            )}
        </div>
    );
}
