const paths = {
  org: "M3 20v-2a5 5 0 0 1 10 0v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5",
  ai: "M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6M16 5h6",
  crm: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M4 10h16M9 10v9",
  log: "M4 7a9 9 0 1 1-1 8M4 3v5h5M12 7v6l4 2",
  overview: "M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z",
  office: "M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M2 12q10 4 20 0M12 13v3",
  code: "m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
  standard: "M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
  folder: "M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v2M3 19l3-8h16l-3 9H5q-2 0-2-2",
  file: "M14 3H5v18h14V8l-5-5v5h5M9 12h6M9 16h4",
  clip: "m20 12-8 8a6 6 0 1 1-8.5-8.5l9-9a4 4 0 0 1 5.6 5.7l-9 9a2 2 0 0 1-2.8-2.8L15 6",
  send: "m21 3-7 18-4-8-8-4 19-6ZM10 13 21 3",
  down: "m6 9 6 6 6-6",
  forward: "m9 6 6 6-6 6",
  close: "m6 6 12 12M6 18 18 6",
  check: "m5 12 4.5 4.5L19 7",
  copy: "M8 8h12v13H8zM15 5V3H4v13h1",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  shield: "m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8.5 11.5 11 14l5-5",
  stop: "M6 6h12v12H6z",
  settings: "M9.6 3.4 10 2h4l.5 2.2 2.4 1.4 2.3-.6 2 3.5-1.6 1.7v3.5l1.6 1.8-2 3.5-2.3-.6-2.4 1.4L14 22h-4l-.5-2.2-2.4-1.4-2.3.6-2-3.5 1.6-1.8v-3.5L2.8 8.5l2-3.5 2.3.6 2.4-1.4zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0",
  inbox: "M3 13 6 5h12l3 8v6H3zM3 13h5l2 2h4l2-2h5",
  alert: "M12 6v8m0 3v1",
};

export function WorkspaceIcon({ name, size = 16 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
