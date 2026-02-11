import JSZip from 'jszip';
import { FamilyMemberConfig, QuestionTemplate, StaticQuestion } from '../types';

export const exportDataToZip = async (
  config: FamilyMemberConfig[],
  customNames: Record<string, string>,
  teachingSequence: string[],
  images: Record<string, string>,
  questionTemplates?: QuestionTemplate[],
  staticQuestions?: StaticQuestion[]
) => {
  const zip = new JSZip();
  
  // 1. Create data.json
  const data = {
    config,
    customNames,
    teachingSequence,
    questionTemplates,
    staticQuestions,
    timestamp: new Date().toISOString()
  };
  zip.file("data.json", JSON.stringify(data, null, 2));

  // 2. Add images folder
  const imgFolder = zip.folder("images");
  if (imgFolder) {
    for (const [id, base64] of Object.entries(images)) {
       // base64 is usually "data:image/png;base64,....."
       const matches = base64.match(/^data:image\/([a-zA-Z+]+);base64,(.+)$/);
       if (matches) {
           const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
           const data = matches[2];
           imgFolder.file(`${id}.${ext}`, data, { base64: true });
       }
    }
  }

  // 3. Generate blob
  const content = await zip.generateAsync({ type: "blob" });
  
  // 4. Trigger download
  const url = URL.createObjectURL(content);
  const a = document.createElement("a");
  a.href = url;
  a.download = `family_tree_backup_${new Date().toISOString().slice(0,10)}.zip`;
  a.click();
  URL.revokeObjectURL(url);
};

export const importDataFromZip = async (file: File) => {
  try {
    const zip = await JSZip.loadAsync(file);
    
    // 1. Load data.json
    const dataFile = zip.file("data.json");
    if (!dataFile) throw new Error("Invalid backup: missing data.json");
    
    const dataStr = await dataFile.async("string");
    const data = JSON.parse(dataStr);
    
    // 2. Load images
    const newImages: Record<string, string> = {};
    const imgFolder = zip.folder("images");
    
    if (imgFolder) {
        const imageFiles = [];
        imgFolder.forEach((relativePath, file) => {
            imageFiles.push({ path: relativePath, file });
        });

        for (const { path, file } of imageFiles) {
            // naive ID extraction: "father.png" -> "father"
            const id = path.split('.')[0];
            const base64 = await file.async("base64");
            
            // Determine mime type from extension
            let mime = "image/png";
            if (path.endsWith("jpg") || path.endsWith("jpeg")) mime = "image/jpeg";
            else if (path.endsWith("webp")) mime = "image/webp";
            
            newImages[id] = `data:${mime};base64,${base64}`;
        }
    }

    return {
        config: data.config,
        customNames: data.customNames,
        teachingSequence: data.teachingSequence,
        images: newImages,
        questionTemplates: data.questionTemplates,
        staticQuestions: data.staticQuestions
    };

  } catch (e) {
    console.error("Import failed", e);
    throw e;
  }
};