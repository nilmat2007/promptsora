import { GoogleGenAI, Type } from "@google/genai";
import { AiGeneratedDetails, Genre } from '../types.ts';

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { 
      type: Type.STRING,
      description: 'ชื่อวิดีโอสไตล์ไวรัลที่น่าดึงดูด เช่น "15วิ สยองขวัญไวรัล - อย่าหันหลังกลับ - ตอนที่ 1"'
    },
    location: { 
      type: Type.STRING, 
      description: "คำอธิบายโดยละเอียดของสถานที่ถ่ายทำที่ตายตัว เช่น 'ห้องนอนที่รกและมีแสงสลัวตอนกลางคืน เสื้อผ้ากระจัดกระจายอยู่บนพื้น แสงเดียวที่มาจากหน้าจอแล็ปท็อป'" 
    },
    characters: {
      type: Type.ARRAY,
      description: "อาร์เรย์ของตัวละคร โดยปกติจะมี 1-2 ตัวสำหรับวิดีโอสั้น",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { 
            type: Type.STRING, 
            description: "ชื่อของตัวละคร หรือชื่อจริงถ้าเป็น cameo" 
          },
          description: { 
            type: Type.STRING, 
            description: "คำอธิบายเต็มรูปแบบหากไม่ใช่ cameo หรือ cameo identifier (เช่น @username) หากเป็น cameo" 
          },
          isCameo: {
            type: Type.BOOLEAN,
            description: "ตั้งค่าเป็น true หากตัวละครนี้เป็น cameo ที่มีตัวตนจริง"
          },
           gender: {
            type: Type.STRING,
            description: "เพศของตัวละคร (เช่น 'ชาย', 'หญิง')."
          },
          age: {
            type: Type.STRING, 
            description: "อายุของตัวละคร (เช่น '25', 'วัยรุ่น')."
          }
        },
         required: ['name', 'description', 'isCameo', 'gender', 'age'],
      }
    },
    timeline: {
      type: Type.ARRAY,
      description: "อาร์เรย์ของเหตุการณ์ในไทม์ไลน์ แต่ละส่วนคือคำอธิบายของเหตุการณ์",
      items: {
        type: Type.OBJECT,
        properties: {
          part: {
            type: Type.INTEGER,
            description: "ลำดับของส่วนในไทม์ไลน์ เริ่มจาก 1"
          },
          description: {
            type: Type.STRING,
            description: "คำอธิบายของสิ่งที่เกิดขึ้นในช่วงเวลานั้น ถ้าเป็น 15 วินาที ให้ใส่ tag (Hook), (Build-up), (Payoff), (Final Impact) ต่อท้าย"
          }
        },
        required: ['part', 'description']
      }
    }
  },
  required: ['title', 'location', 'characters', 'timeline'],
};

export const generatePromptDetails = async (apiKey: string, idea: string, genre: Genre, duration: number, images: {base64: string, mimeType: string}[]): Promise<AiGeneratedDetails> => {
  if (!apiKey) {
    throw new Error("ยังไม่ได้ตั้งค่า Gemini API key");
  }

  const ai = new GoogleGenAI({ apiKey });

  const imagePromptPart = images.length > 0 ? "ใช้รูปภาพที่แนบมาเป็นแรงบันดาลใจหลักสำหรับสไตล์, ตัวละคร, และบรรยากาศของสถานที่" : "";
  const numParts = duration === 15 ? 4 : (duration / 15) * 4;
  
  const prompt = `คุณคือ “Viral Cinematic Director AI” ผู้เชี่ยวชาญการสร้างวิดีโอสำหรับ Sora 2
หน้าที่ของคุณคือรับไอเดียง่ายๆ จากผู้ใช้ แล้วขยายความเป็นแผนการถ่ายทำวิดีโอไวรัลที่มีความยาว ${duration} วินาทีที่ละเอียดและสมบูรณ์
สำหรับตัวละคร ให้ระบุชื่อ, คำอธิบาย, เพศ, และอายุให้ครบถ้วน คุณสามารถสร้างตัวละครใหม่พร้อมคำอธิบายโดยละเอียด หรือจะระบุเป็น cameo ที่มีตัวตนจริงก็ได้ (เช่น @pheem.tha) หากคุณตัดสินใจใช้ cameo ให้ตั้งค่า isCameo เป็น true และใส่ cameo identifier ในช่อง description
${imagePromptPart}

ไอเดียของผู้ใช้: "${idea}"
แนวของวิดีโอ: "${genre}"
ความยาว: ${duration} วินาที

สร้าง JSON object ที่สอดคล้องกับ schema ที่กำหนด โดยสร้างไทม์ไลน์ที่มี ${numParts} ส่วนที่ต่อเนื่องกัน
- ถ้าเป็นวิดีโอ 15 วินาที ให้แบ่งเป็น 4 ส่วนที่ชัดเจน: Hook, Build-up, Payoff, และ Final Impact โดยใส่ tag ต่อท้ายคำอธิบาย
- ถ้าเป็นวิดีโอที่ยาวกว่า 15 วินาที ให้สร้างเรื่องราวที่ต่อเนื่องกันไปเรื่อยๆ ตามจำนวนส่วน
จงมีความคิดสร้างสรรค์, เฉพาะเจาะจง, และปฏิบัติตามหลักการ Character Lock, Location Lock, และ Viral Timeline ทำให้ผลลัพธ์ออกมาดูเป็นภาพยนตร์, น่าดึงดูด, และพร้อมสำหรับการผลิต`;

  try {
    const imageParts = images.map(img => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.base64.split(',')[1] // Remove the data URI prefix e.g., "data:image/jpeg;base64,"
      }
    }));
    
    const contents = { parts: [{text: prompt}, ...imageParts] };

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    if (!response.candidates || response.candidates.length === 0) {
      console.error("AI response has no candidates:", JSON.stringify(response));
      throw new Error("AI ไม่ได้ส่งข้อมูลใดๆ กลับมา");
    }

    const finishReason = response.candidates[0].finishReason;
    if (finishReason && finishReason !== 'STOP') {
      throw new Error(`การสร้างเนื้อหาถูกหยุดโดย AI เนื่องจาก: ${finishReason} กรุณาลองปรับเปลี่ยนไอเดียของคุณ`);
    }

    const text = response.text;
    if (!text) {
      console.error("Received an empty response from the AI. Full response object:", JSON.stringify(response));
      throw new Error("Received an empty response from the AI, even though generation was successful.");
    }

    // Clean potential markdown code block fences
    const cleanedText = text.replace(/^```json\s*|```\s*$/g, '');
    const parsed = JSON.parse(cleanedText);
    return parsed as AiGeneratedDetails;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error && (error.message.includes('การสร้างเนื้อหาถูกหยุดโดย AI') || error.message.includes('AI ไม่ได้ส่งข้อมูลใดๆ'))) {
        throw error; // Re-throw our more specific error
    }
    throw new Error("สร้างรายละเอียดด้วย AI ไม่สำเร็จ กรุณาตรวจสอบคอนโซลสำหรับข้อมูลเพิ่มเติม");
  }
};