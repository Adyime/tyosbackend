'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Bold, 
  Italic, 
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Link,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Code,
  Undo,
  Redo,
  Upload
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface AdvancedRichTextEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

const AdvancedRichTextEditor: React.FC<AdvancedRichTextEditorProps> = ({
  value = '',
  onChange,
  placeholder = "Start writing...",
  className,
  readOnly = false
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isActive, setIsActive] = useState({
    bold: false,
    italic: false,
    underline: false,
  });
  const [imageInserting, setImageInserting] = useState(false);

  // Effect to sync the editor content when value prop changes
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const executeCommand = useCallback((command: string, value?: string) => {
    if (readOnly) return;
    
    document.execCommand(command, false, value);
    
    // Update active states
    setIsActive({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
    });
    
    // Get updated content
    if (editorRef.current && onChange) {
      onChange(editorRef.current.innerHTML);
    }
  }, [onChange, readOnly]);

  const handleInput = useCallback(() => {
    if (editorRef.current && onChange) {
      onChange(editorRef.current.innerHTML);
    }
  }, [onChange]);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    executeCommand('insertText', text);
  }, [executeCommand]);

  const handleImageUpload = useCallback(async (file: File) => {
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    setImageInserting(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('alt', `Content image ${Date.now()}`);

      const response = await fetch('/api/admin/blog-images', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const imageData = await response.json();
      
      // Insert image into editor
      if (editorRef.current) {
        console.log('Inserting image with URL:', imageData.url);
        
        // Focus the editor first to ensure we have a valid selection
        editorRef.current.focus();
        
        // Create image HTML with better fallback styling
        const imgHtml = `<div><img src="${imageData.url}" alt="${imageData.alt || 'Uploaded image'}" style="max-width: 100%; height: auto; border-radius: 0.375rem; margin: 1rem 0; display: block;" /></div>`;
        
        // Check if editor has content, if not just set it, otherwise append
        if (!editorRef.current.innerHTML.trim() || editorRef.current.innerHTML.trim() === '<br>') {
          // Empty editor, set the image as first content
          editorRef.current.innerHTML = imgHtml;
          console.log('Set image as first content');
        } else {
          // Editor has content, try to insert at cursor or append
          try {
            const success = document.execCommand('insertHTML', false, imgHtml);
            console.log('execCommand insertHTML success:', success);
            
            if (!success) {
              // Fallback: append to end
              console.log('execCommand failed, appending to end');
              editorRef.current.innerHTML = editorRef.current.innerHTML + imgHtml;
            }
          } catch (e) {
            // Another fallback for older browsers
            console.log('execCommand error, using innerHTML fallback:', e);
            editorRef.current.innerHTML = editorRef.current.innerHTML + imgHtml;
          }
        }
        
        // Small delay to ensure DOM is updated, then trigger onChange
        setTimeout(() => {
          if (editorRef.current && onChange) {
            onChange(editorRef.current.innerHTML);
          }
        }, 100);
      }
      
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Image upload error:', error);
      toast.error('Failed to upload image');
    } finally {
      setImageInserting(false);
    }
  }, [onChange]);

  const handleImageButtonClick = useCallback(() => {
    // Focus the editor first to ensure proper cursor position
    if (editorRef.current) {
      editorRef.current.focus();
    }
    fileInputRef.current?.click();
  }, []);

  const insertLink = useCallback(() => {
    const url = prompt('Enter link URL:');
    if (url) {
      executeCommand('createLink', url);
    }
  }, [executeCommand]);

  const Toolbar = () => (
    <div className="flex items-center gap-1 p-3 border-b border-gray-200 flex-wrap bg-gray-50">
      {/* Formatting */}
      <Button 
        type="button"
        variant={isActive.bold ? "default" : "ghost"} 
        size="sm"
        onClick={() => executeCommand('bold')}
        disabled={readOnly}
        title="Bold"
      >
        <Bold className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant={isActive.italic ? "default" : "ghost"} 
        size="sm"
        onClick={() => executeCommand('italic')}
        disabled={readOnly}
        title="Italic"
      >
        <Italic className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant={isActive.underline ? "default" : "ghost"} 
        size="sm"
        onClick={() => executeCommand('underline')}
        disabled={readOnly}
        title="Underline"
      >
        <Underline className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('strikethrough')}
        disabled={readOnly}
        title="Strikethrough"
      >
        <Strikethrough className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Headings */}
      <select 
        className="px-3 py-1 text-sm border border-gray-300 rounded bg-white"
        onChange={(e) => executeCommand('formatBlock', e.target.value)}
        disabled={readOnly}
        defaultValue="div"
      >
        <option value="div">Normal</option>
        <option value="h1">Heading 1</option>
        <option value="h2">Heading 2</option>
        <option value="h3">Heading 3</option>
        <option value="h4">Heading 4</option>
        <option value="h5">Heading 5</option>
        <option value="h6">Heading 6</option>
      </select>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Alignment */}
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('justifyLeft')}
        disabled={readOnly}
        title="Align Left"
      >
        <AlignLeft className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('justifyCenter')}
        disabled={readOnly}
        title="Align Center"
      >
        <AlignCenter className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('justifyRight')}
        disabled={readOnly}
        title="Align Right"
      >
        <AlignRight className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Lists */}
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('insertUnorderedList')}
        disabled={readOnly}
        title="Bullet List"
      >
        <List className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('insertOrderedList')}
        disabled={readOnly}
        title="Numbered List"
      >
        <ListOrdered className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Media */}
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('formatBlock', 'blockquote')}
        disabled={readOnly}
        title="Quote"
      >
        <Quote className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={insertLink}
        disabled={readOnly}
        title="Insert Link"
      >
        <Link className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={handleImageButtonClick}
        disabled={readOnly || imageInserting}
        title="Upload Image"
      >
        {imageInserting ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
        ) : (
          <Upload className="h-4 w-4" />
        )}
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Code */}
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('formatBlock', 'pre')}
        disabled={readOnly}
        title="Code Block"
      >
        <Code className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Undo/Redo */}
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('undo')}
        disabled={readOnly}
        title="Undo"
      >
        <Undo className="h-4 w-4" />
      </Button>
      <Button 
        type="button"
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('redo')}
        disabled={readOnly}
        title="Redo"
      >
        <Redo className="h-4 w-4" />
      </Button>
    </div>
  );

  return (
    <div className={cn("border border-gray-300 rounded-lg overflow-hidden bg-white", className)}>
      <Toolbar />
      <div
        ref={editorRef}
        contentEditable={!readOnly}
        className="p-4 min-h-[300px] max-h-[600px] overflow-y-auto focus:outline-none prose prose-sm max-w-none"
        style={{ 
          wordBreak: 'break-word',
          lineHeight: '1.6'
        }}
        onInput={handleInput}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        suppressContentEditableWarning={true}
      />
      
      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleImageUpload(file);
          }
        }}
      />
      
      <style jsx>{`
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
        
        [contenteditable] h1, [contenteditable] h2, [contenteditable] h3,
        [contenteditable] h4, [contenteditable] h5, [contenteditable] h6 {
          font-weight: bold;
          margin: 1rem 0 0.5rem 0;
        }
        
        [contenteditable] h1 { font-size: 2rem; }
        [contenteditable] h2 { font-size: 1.5rem; }
        [contenteditable] h3 { font-size: 1.25rem; }
        [contenteditable] h4 { font-size: 1.125rem; }
        [contenteditable] h5 { font-size: 1rem; }
        [contenteditable] h6 { font-size: 0.875rem; }
        
        [contenteditable] p {
          margin: 0.5rem 0;
        }
        
        [contenteditable] blockquote {
          border-left: 4px solid #e5e7eb;
          padding-left: 1rem;
          margin: 1rem 0;
          font-style: italic;
          color: #6b7280;
        }
        
        [contenteditable] ul, [contenteditable] ol {
          margin: 0.5rem 0;
          padding-left: 2rem;
        }
        
        [contenteditable] li {
          margin: 0.25rem 0;
        }
        
        [contenteditable] pre {
          background-color: #f3f4f6;
          border: 1px solid #d1d5db;
          border-radius: 0.375rem;
          padding: 1rem;
          overflow-x: auto;
          font-family: 'Courier New', monospace;
          margin: 1rem 0;
        }
        
        [contenteditable] a {
          color: #3b82f6;
          text-decoration: underline;
        }
        
        [contenteditable] img {
          max-width: 100%;
          height: auto;
          border-radius: 0.375rem;
          margin: 1rem 0;
          display: block;
        }
      `}</style>
    </div>
  );
};

export default AdvancedRichTextEditor;