import type { CrimeIncident } from "../types";
import { parseCrimeCsv } from "../utils/csv";

interface CsvFileRequest {
  path: string;
  label: string;
}

interface CsvWorkerRequest {
  files: CsvFileRequest[];
}

interface CsvWorkerSuccess {
  type: "success";
  incidents: CrimeIncident[];
}

interface CsvWorkerError {
  type: "error";
  message: string;
}

self.onmessage = async (event: MessageEvent<CsvWorkerRequest>) => {
  try {
    const parsedByFile = await Promise.all(
      event.data.files.map(async (file) => {
        const response = await fetch(file.path);

        if (!response.ok) {
          throw new Error(`No se pudo cargar ${file.path}. Estado HTTP: ${response.status}`);
        }

        const csvText = await response.text();
        return parseCrimeCsv(csvText, file.label);
      }),
    );

    const response: CsvWorkerSuccess = {
      type: "success",
      incidents: parsedByFile.flat(),
    };

    self.postMessage(response);
  } catch (error) {
    const response: CsvWorkerError = {
      type: "error",
      message: error instanceof Error ? error.message : "Ocurrio un error al cargar los CSV.",
    };

    self.postMessage(response);
  }
};

export {};
