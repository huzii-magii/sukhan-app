import React, { useState } from 'react';
import {
  AppSettings,
  CustomStyleConfig,
  SukhanEntry,
  TemplateStyle,
  WallpaperItem,
} from '../types/sukhan';
import { ReadabilityReport } from '../utils/contrastAnalysis';
import { StylesGalleryTab } from './StylesGalleryTab';
import { WallpapersTab } from './WallpapersTab';

interface DesignTabProps {
  templates: TemplateStyle[];
  myStyles: TemplateStyle[];
  selectedStyleId: string;
  customConfig: CustomStyleConfig;
  currentEntry: SukhanEntry;
  wallpapers: WallpaperItem[];
  selectedWallpaper: WallpaperItem;
  settings: AppSettings;
  accentHex: string;
  readabilityReport: ReadabilityReport;
  initialSubTab?: 'styles' | 'wallpapers';
  onSelectTemplate: (template: TemplateStyle) => void;
  onUpdateConfig: (patch: Partial<CustomStyleConfig>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetStyle: () => void;
  onSaveMyStyle: (name: string) => void;
  onDeleteMyStyle: (id: string) => void;
  onSelectWallpaper: (id: string) => void;
  onUpdateWallpaper: (id: string, patch: Partial<WallpaperItem>) => void;
  onUploadWallpapers: (files: FileList) => void;
  onRequestUploadPermission: (triggerPicker: () => void) => void;
  onRequestDeleteWallpaper: (wp: WallpaperItem) => void;
  onOpenDownloadSheet: () => void;
}

export const DesignTab: React.FC<DesignTabProps> = ({
  templates,
  myStyles,
  selectedStyleId,
  customConfig,
  currentEntry,
  wallpapers,
  selectedWallpaper,
  settings,
  accentHex,
  readabilityReport,
  initialSubTab = 'styles',
  onSelectTemplate,
  onUpdateConfig,
  onUpdateSettings,
  onResetStyle,
  onSaveMyStyle,
  onDeleteMyStyle,
  onSelectWallpaper,
  onUpdateWallpaper,
  onUploadWallpapers,
  onRequestUploadPermission,
  onRequestDeleteWallpaper,
  onOpenDownloadSheet,
}) => {
  const [subTab, setSubTab] = useState<'styles' | 'wallpapers'>(initialSubTab);

  return (
    <div className="flex flex-col">
      {/* Top Segmented Control: Styles | Wallpapers */}
      <div className="px-4 pt-1 pb-2">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
          <button
            type="button"
            onClick={() => setSubTab('styles')}
            className={`min-h-[38px] rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
              subTab === 'styles'
                ? 'font-semibold shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={
              subTab === 'styles'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : undefined
            }
          >
            Styles (50+)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('wallpapers')}
            className={`min-h-[38px] rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
              subTab === 'wallpapers'
                ? 'font-semibold shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={
              subTab === 'wallpapers'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : undefined
            }
          >
            Wallpapers ({wallpapers.length})
          </button>
        </div>
      </div>

      {subTab === 'styles' ? (
        <StylesGalleryTab
          templates={templates}
          myStyles={myStyles}
          selectedStyleId={selectedStyleId}
          customConfig={customConfig}
          currentEntry={currentEntry}
          wallpaper={selectedWallpaper}
          settings={settings}
          accentHex={accentHex}
          readabilityReport={readabilityReport}
          onSelectTemplate={onSelectTemplate}
          onUpdateConfig={onUpdateConfig}
          onUpdateSettings={onUpdateSettings}
          onResetStyle={onResetStyle}
          onSaveMyStyle={onSaveMyStyle}
          onDeleteMyStyle={onDeleteMyStyle}
        />
      ) : (
        <WallpapersTab
          wallpapers={wallpapers}
          selectedWallpaperId={selectedWallpaper.id}
          onSelectWallpaper={onSelectWallpaper}
          onUpdateWallpaper={onUpdateWallpaper}
          onUploadWallpapers={onUploadWallpapers}
          onRequestUploadPermission={onRequestUploadPermission}
          onRequestDeleteWallpaper={onRequestDeleteWallpaper}
          onOpenDownloadSheet={onOpenDownloadSheet}
        />
      )}
    </div>
  );
};
