import { useState, useCallback, useEffect } from "react";
import { submitForm } from "../api/client";
import { Upload, Send, CheckCircle, AlertCircle, X, Image } from "lucide-react";

export default function SubmitForm() {
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // 从 localStorage 读取上次输入的姓名学号
  useEffect(() => {
    const savedName = localStorage.getItem("submission_name");
    const savedStudentId = localStorage.getItem("submission_student_id");
    if (savedName) setName(savedName);
    if (savedStudentId) setStudentId(savedStudentId);
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selected]);
      setError("");
    }
  }, []);

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");
      setSuccess(false);

      if (!name.trim() || !studentId.trim()) {
        setError("请填写姓名和学号");
        return;
      }
      if (files.length === 0) {
        setError("请至少上传一个附件");
        return;
      }

      setLoading(true);
      try {
        const formData = new FormData();
        formData.append("name", name.trim());
        formData.append("student_id", studentId.trim());
        files.forEach((file) => formData.append("files", file));
        await submitForm(formData);
        setSuccess(true);
        setFiles([]);
        // 保存姓名学号到 localStorage
        localStorage.setItem("submission_name", name.trim());
        localStorage.setItem("submission_student_id", studentId.trim());
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "提交失败";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [name, studentId, files]
  );

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white rounded-2xl shadow-lg p-4 sm:p-8">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 text-center">
        笔记打卡提交
      </h2>

      {success && (
        <div className="mb-4 flex items-center gap-2 text-green-600 bg-green-50 rounded-lg px-4 py-3 text-sm sm:text-base">
          <CheckCircle size={18} />
          <span>提交成功！</span>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 text-red-600 bg-red-50 rounded-lg px-4 py-3 text-sm sm:text-base">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            姓名
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="请输入姓名"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            学号
          </label>
          <input
            type="text"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="请输入学号"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            附件 / 照片
          </label>
          <label className="flex items-center justify-center w-full h-28 sm:h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors">
            <div className="flex flex-col items-center text-gray-500">
              <Image size={24} className="mb-1.5 sm:mb-2" />
              <span className="text-sm">
                {files.length > 0 ? `已选 ${files.length} 个文件` : "点击上传文件或照片"}
              </span>
              <span className="text-xs text-gray-400 mt-1">
                支持照片多选、任意文件格式
              </span>
            </div>
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,.doc,.docx,.txt,.md,.zip,.rar"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {files.length > 0 && (
            <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate max-w-[200px] sm:max-w-xs">{file.name}</span>
                    <span className="text-gray-400 shrink-0">{formatSize(file.size)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="text-gray-400 hover:text-red-500 shrink-0 ml-2"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-3 text-base font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          <Send size={18} />
          {loading ? "提交中..." : `提交打卡${files.length > 0 ? ` (${files.length}个)` : ""}`}
        </button>
      </form>
    </div>
  );
}
