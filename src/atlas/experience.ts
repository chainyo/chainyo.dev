import geology from "../assets/experience/material-difference.png";
import aqueduct from "../assets/experience/kubeply.png";
import catalogue from "../assets/experience/chaptr.png";
import annotation from "../assets/experience/mistral.png";
import library from "../assets/experience/owkin.png";
import microphones from "../assets/experience/wordcab.png";
import optics from "../assets/experience/arkea.png";

export const experience = [
  {
    id: "material-difference",
    scene: geology,
    alt: "A surveyor’s instrument overlooks a copper seam in a mountain cutaway.",
    logo: "png",
    name: "Material Difference",
    date: "Sep 2026 – present",
    role: "Founding Engineer · MLOps & Data Engineering",
    detail:
      "I build the pipelines that prepare our data and the infrastructure we use to train and run our models.",
  },
  {
    id: "kubeply",
    scene: aqueduct,
    alt: "An engineer checks a cracked arch with a plumb line.",
    logo: "svg",
    name: "Kubeply",
    date: "Apr – Sep 2026",
    role: "Founder",
    detail:
      "I founded Kubeply to help teams test infrastructure changes before deployment. I wrote the entire codebase, including a benchmark that tests how well AI agents can repair broken Kubernetes clusters.",
  },
  {
    id: "mistral",
    scene: annotation,
    alt: "A scribe marks individual bird drawings with a red quill.",
    logo: "svg",
    name: "Mistral AI",
    date: "Mar – Jul 2026",
    role: "Senior Data Annotator · Freelance",
    detail: "I annotated coding trajectories in reinforcement learning environments, reviewing each step an agent took to solve a programming task.",
  },
  {
    id: "chaptr",
    scene: catalogue,
    alt: "An open card catalogue drawer sits beside three leather-bound books.",
    logo: "svg",
    name: "CHAPTR",
    date: "Mar – Jul 2026",
    role: "Senior AI Engineer · Freelance",
    detail: "I built a fast new Rust parser for publishers’ book catalogues and kept it up to date with the ONIX specification.",
  },
  {
    id: "owkin",
    scene: library,
    alt: "A researcher compares a model of a heart with anatomical drawings in a library.",
    logo: "png",
    name: "Owkin",
    date: "Oct 2023 – Jan 2026",
    role: "Machine Learning Engineer I → II",
    detail:
      "I built the retrieval layer for a RAG system that drew on 50 million PubMed papers to answer researchers’ questions.",
  },
  {
    id: "wordcab",
    scene: microphones,
    alt: "Two microphones flank a notebook filled with shorthand.",
    logo: "svg",
    name: "Wordcab",
    date: "Oct 2022 – Oct 2023",
    role: "ML Engineer & Developer Evangelist",
    detail:
      "I built Wordcab’s transcription service, Python SDK and speech recognition benchmark from scratch. The service had to process many audio files at once and keep track of who said what in each recording.",
  },
  {
    id: "arkea",
    scene: optics,
    alt: "A brass lens projects an inverted image of a bank onto a screen.",
    logo: "svg",
    name: "Crédit Mutuel Arkéa",
    date: "Jun 2021 – Feb 2023",
    role: "Machine Learning Engineer",
    detail:
      "I trained and deployed computer vision models to analyse documents for the bank.",
  },
];
