'use client';

import React, { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Bold, 
  Italic, 
  Underline, 
  List,
  ListOrdered,
  Quote,
  Image,
  Link,

  AlignLeft,
  AlignCenter,
  AlignRight,
  Code,
  Undo,
  Redo
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value = '',
  onChange,
  placeholder = "Start writing...",
  className,
  readOnly = false
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isActive, setIsActive] = useState({
    bold: false,
    italic: false,
    underline: false,
  });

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

  const insertImage = useCallback(() => {
    const url = prompt('Enter image URL:');
    if (url) {
      const img = document.createElement('img');
      img.src = url;
      img.alt = 'Inserted image';
      img.style.maxWidth = '100%';
      img.style.height = 'auto';
      
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.insertNode(img);
        range.collapse(false);
      }
    }
  }, []);

  const insertLink = useCallback(() => {
    const url = prompt('Enter link URL:');
    if (url) {
      executeCommand('createLink', url);
    }
  }, [executeCommand]);

  const Toolbar = () => (
    <div className="flex items-center gap-1 p-2 border-b border-gray-200 flex-wrap bg-gray-50">
      {/* Formatting */}
      <Button 
        variant={isActive.bold ? "default" : "ghost"} 
        size="sm"
        onClick={() => executeCommand('bold')}
        disabled={readOnly}
      >
        <Bold className="h-4 w-4" />
      </Button>
      <Button 
        variant={isActive.italic ? "default" : "ghost"} 
        size="sm"
        onClick={() => executeCommand('italic')}
        disabled={readOnly}
      >
        <Italic className="h-4 w-4" />
      </Button>
      <Button 
        variant={isActive.underline ? "default" : "ghost"} 
        size="sm"
        onClick={() => executeCommand('underline')}
        disabled={readOnly}
      >
        <Underline className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Headings */}
      <select 
        className="px-2 py-1 text-sm border border-gray-300 rounded"
        onChange={(e) => executeCommand('formatBlock', e.target.value)}
        disabled={readOnly}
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
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('justifyLeft')}
        disabled={readOnly}
      >
        <AlignLeft className="h-4 w-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('justifyCenter')}
        disabled={readOnly}
      >
        <AlignCenter className="h-4 w-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('justifyRight')}
        disabled={readOnly}
      >
        <AlignRight className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Lists */}
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('insertUnorderedList')}
        disabled={readOnly}
      >
        <List className="h-4 w-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('insertOrderedList')}
        disabled={readOnly}
      >
        <ListOrdered className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Media */}
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('formatBlock', 'blockquote')}
        disabled={readOnly}
      >
        <Quote className="h-4 w-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm"
        onClick={insertLink}
        disabled={readOnly}
      >
        <Link className="h-4 w-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm"
        onClick={insertImage}
        disabled={readOnly}
      >
        <Image className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Code */}
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('formatBlock', 'pre')}
        disabled={readOnly}
      >
        <Code className="h-4 w-4" />
      </Button>
      
      <Separator orientation="vertical" className="h-6" />
      
      {/* Undo/Redo */}
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('undo')}
        disabled={readOnly}
      >
        <Undo className="h-4 w-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => executeCommand('redo')}
        disabled={readOnly}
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
        className="p-4 min-h-[200px] max-h-[600px] overflow-y-auto focus:outline-none prose prose-sm max-w-none"
        style={{ 
          wordBreak: 'break-word',
          lineHeight: '1.6'
        }}
        onInput={handleInput}
        onPaste={handlePaste}
        dangerouslySetInnerHTML={{ __html: value }}
        data-placeholder={placeholder}
        suppressContentEditableWarning={true}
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
          alt: 'Content image';
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;