/**
 * SubMagic Editor Screen - Modular Professional SaaS UI
 * Screen utama untuk edit subtitle dan video dengan timeline profesional
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '../styles/Colors';
import { TextStyles } from '../styles/Typography';
import { Spacing, BorderRadius } from '../styles/GlobalStyles';
import ASRService from '../services/ASRService';
import StorageService from '../services/StorageService';

import { preprocessTranscription } from '../utils/preProcessor';
import { smartLineBreakCompact } from '../utils/lineBreaker';
import { createProject, generateProjectTitle } from '../utils/ProjectUtils';
import VideoThumbnailGenerator from '../utils/VideoThumbnailGenerator';
import MediaService from '../services/MediaService';

// Modular Components
import VideoPlayer from '../components/editor/VideoPlayer';
import VideoControls from '../components/editor/VideoControls';
import TabContainer from '../components/editor/TabContainer';
import SubtitleTemplateTab from '../components/editor/SubtitleTemplateTab';
import SubtitleEditTab from '../components/editor/SubtitleEditTab';

const {width, height} = Dimensions.get('window');

/**
 * Editor Screen Component
 * Interface untuk edit video dan subtitle dengan timeline profesional
 */
const EditorScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { videoUri, videoName, projectId } = route.params || {};
  const videoRef = useRef(null);
  
  // Core State Management
  const [isProcessing, setIsProcessing] = useState(true);
  const [progress, setProgress] = useState(0);
  const [subtitles, setSubtitles] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);

  // Suppress progress updates right after manual seek to avoid flicker
  const seekSuppressRef = useRef(0);
  
  // Project Management
  const [currentProject, setCurrentProject] = useState(null);
  // Helper to strip file extension
  const stripExtension = (name) => {
    if (!name) return '';
    return name.replace(/\.[a-zA-Z0-9]{2,4}$/, '');
  };
  const [projectTitle, setProjectTitle] = useState(() => {
    if (videoName) return stripExtension(videoName);
    return generateProjectTitle();
  });
  const [titleEditVisible, setTitleEditVisible] = useState(false);
  const [videoDimensions, setVideoDimensions] = useState(null);
  
  // UI State
  const [activeTab, setActiveTab] = useState('templates');
  const [subtitlePosition, setSubtitlePosition] = useState({ x: 0.5, y: 0.85 });
  const [subtitleScale, setSubtitleScale] = useState(1);
  // Trigger key for forcing auto-center in edit tab
  const [centerTriggerKey, setCenterTriggerKey] = useState(0);
  // Template + style state
  const [currentTemplateId, setCurrentTemplateId] = useState('shortMinimal');
  const [currentSubtitleStyle, setCurrentSubtitleStyle] = useState(null);
  const [currentLinebreakConfig, setCurrentLinebreakConfig] = useState(null);
  const [currentPerWordConfig, setCurrentPerWordConfig] = useState(null);
  // Keep base words from ASR to allow re-breaking on template change
  const baseWordsRef = useRef([]);
  // Debounce timer for persisting scale/position changes
  const persistScalePosDebounceRef = useRef(null);
  // Debounce timer for applying linebreak changes
  const linebreakApplyDebounceRef = useRef(null);
  // Track if user performed manual subtitle text edits
  const [hasManualEdits, setHasManualEdits] = useState(false);
  const lastExitSaveRef = useRef(0);
  // Refs to avoid stale state inside async processing
  const templateIdRef = useRef('shortMinimal');
  const linebreakConfigRef = useRef(null);
  React.useEffect(() => { templateIdRef.current = currentTemplateId || 'shortMinimal'; }, [currentTemplateId]);
  React.useEffect(() => { linebreakConfigRef.current = currentLinebreakConfig || null; }, [currentLinebreakConfig]);
  // Update linebreak config and re-break subtitles strictly
  const handleLinebreakChange = React.useCallback((lb) => {
    const normalizedLB = {
      ...(lb || {}),
      maxWordsPerSegment: (lb && (lb.maxWordsPerSegment ?? lb.targetWordsPerSegment)) ?? 8,
      targetWordsPerSegment: (lb && (lb.targetWordsPerSegment ?? lb.maxWordsPerSegment)) ?? 8,
    };
    setCurrentLinebreakConfig(normalizedLB);
    if (linebreakApplyDebounceRef.current) {
      clearTimeout(linebreakApplyDebounceRef.current);
    }
    linebreakApplyDebounceRef.current = setTimeout(() => {
      try {
        let words = [];
        let preserveManualEdits = hasManualEdits || (currentProject && currentProject.manualEdited);
        
        // If user has made manual edits, derive words from edited subtitles
        if (preserveManualEdits && Array.isArray(subtitles) && subtitles.length > 0) {
          const collected = [];
          for (const seg of subtitles) {
            if (Array.isArray(seg.words)) {
              for (const w of seg.words) {
                if (w && typeof w.text === 'string') {
                  collected.push({ word: w.text, start: Math.round((w.start ?? seg.start ?? 0) * 1000), end: Math.round((w.end ?? w.start ?? seg.end ?? 0) * 1000) });
                }
              }
            } else if (typeof seg.text === 'string') {
              // Split seg.text and bucket evenly in ms
              const tokens = seg.text.trim().split(/\s+/).filter(Boolean);
              const s0 = Math.round((seg.start || 0) * 1000);
              const s1 = Math.round((seg.end || seg.start || 0) * 1000);
              const dur = Math.max(0, s1 - s0);
              const N = Math.max(1, tokens.length);
              tokens.forEach((t, i) => {
                const t0 = s0 + Math.floor((dur * i) / N);
                const t1 = s0 + Math.floor((dur * (i + 1)) / N);
                collected.push({ word: t, start: t0, end: t1 });
              });
            }
          }
          if (collected.length) words = collected;
        } else {
          // Use original base words from ASR
          words = baseWordsRef.current || [];
        }
        
        if (!words.length) return;
  const segments = smartLineBreakCompact(words, normalizedLB || {});
        const processed = segments.map((seg, idx) => ({
          id: idx + 1,
          start: (seg.start ?? 0) / 1000,
          end: (seg.end ?? 0) / 1000,
          text: seg.text,
          confidence: 1,
          words: Array.isArray(seg.words)
            ? seg.words.map(w => ({ text: w.text, start: (w.start ?? seg.start ?? 0) / 1000, end: (w.end ?? w.start ?? seg.end ?? 0) / 1000 }))
            : undefined,
        }));
        setSubtitles(processed);
        // Persist immediately so it doesn't get lost
        if (currentProject) {
          const updatedProject = {
            ...currentProject,
            subtitles: processed,
            subtitleCount: processed.length,
            updatedAt: new Date().toISOString(),
            templateId: currentTemplateId || currentProject.templateId || 'shortMinimal',
            subtitleStyle: currentSubtitleStyle || currentProject.subtitleStyle || null,
            linebreakConfig: normalizedLB || currentProject.linebreakConfig || null,
            perWordConfig: currentPerWordConfig || currentProject.perWordConfig || null,
            baseWords: baseWordsRef.current && baseWordsRef.current.length ? baseWordsRef.current : currentProject.baseWords,
            subtitleScale,
            subtitlePosition,
            manualEdited: preserveManualEdits,
          };
          StorageService.saveProject(updatedProject).then(() => setCurrentProject(updatedProject)).catch(() => {});
        }
      } catch (e) {
        console.warn('[EditorScreen] Failed to re-break with new linebreak config', e);
      }
    }, 250);
  }, [currentProject, currentTemplateId, currentSubtitleStyle, currentPerWordConfig, subtitleScale, subtitlePosition, subtitles, hasManualEdits]);

  // Persist subtitle scale/position whenever they change (debounced)
  React.useEffect(() => {
    if (!currentProject) return;
    try {
      if (persistScalePosDebounceRef.current) {
        clearTimeout(persistScalePosDebounceRef.current);
      }
      persistScalePosDebounceRef.current = setTimeout(async () => {
        try {
          const updatedProject = {
            ...currentProject,
            subtitleScale,
            subtitlePosition,
            updatedAt: new Date().toISOString(),
          };
          await StorageService.saveProject(updatedProject);
          setCurrentProject(updatedProject);
        } catch (e) {
          console.warn('Failed to persist scale/position:', e?.message || e);
        }
      }, 400);
    } catch {}
    return () => {
      if (persistScalePosDebounceRef.current) {
        clearTimeout(persistScalePosDebounceRef.current);
        persistScalePosDebounceRef.current = null;
      }
    };
  }, [subtitleScale, subtitlePosition, currentProject]);
  
  // Tab Configuration
  const tabs = React.useMemo(() => ([
    { id: 'templates', title: 'Templates', icon: 'style' },
    { id: 'edit', title: 'Edit', icon: 'edit' }
  ]), []);

  // Force auto-center only when Edit tab is active AND video is playing
  React.useEffect(() => {
    if (activeTab === 'edit' && isPlaying) {
      setCenterTriggerKey((k) => k + 1);
    }
  }, [activeTab, isPlaying]);
  
  /**
   * Mendapatkan subtitle yang sedang aktif berdasarkan waktu
   */
  // Track active subtitle by id to avoid per-frame recomputations
  const [currentSubtitleId, setCurrentSubtitleId] = React.useState(null);
  const currentSubtitleIndexRef = React.useRef(-1);
  const currentSubtitle = React.useMemo(() => {
    if (!subtitles.length || currentSubtitleId == null) return null;
    return subtitles.find(s => s.id === currentSubtitleId) || null;
  }, [subtitles, currentSubtitleId]);
  
  /**
   * Format waktu dalam detik menjadi format MM:SS
   */
  const formatTime = React.useCallback((timeInSeconds) => {
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    const ms = Math.floor((timeInSeconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }, []);

  
  /**
   * Debug function to log current state
   */
  const debugProjectState = (label, project = null) => {
    console.log(`🔍 [${label}] Project Debug:`, {
      params: { projectId, videoUri, videoName },
      currentProjectId: currentProject?.id,
      projectTitle,
      subtitleCount: subtitles.length,
      isProcessing,
      loadedProject: project ? {
        id: project.id,
        title: project.title,
        status: project.status,
        subtitleCount: project.subtitles?.length || 0,
        hasVideoUri: !!project.videoUri,
        duration: project.duration
      } : null
    });
  };

  /**
   * Initialize or load existing project
   */
  React.useEffect(() => {
    const initializeProject = async () => {
      debugProjectState('INIT_START');
      
      if (projectId) {
        // Load existing project
        try {
          const project = await StorageService.getProject(projectId);
          console.log('📁 Loaded project:', {
            id: project?.id,
            title: project?.title,
            status: project?.status,
            subtitleCount: project?.subtitles?.length || 0,
            hasVideoUri: !!project?.videoUri,
            duration: project?.duration
          });
          
          if (project) {
            debugProjectState('PROJECT_LOADED', project);
            setCurrentProject(project);
            setProjectTitle(stripExtension(project.title) || generateProjectTitle());
            // Restore persisted position/scale if present
            if (typeof project.subtitleScale === 'number') setSubtitleScale(project.subtitleScale);
            if (project.subtitlePosition && typeof project.subtitlePosition === 'object') setSubtitlePosition(project.subtitlePosition);
            if (project.manualEdited) setHasManualEdits(true);
            
            // Set video duration from saved project
            if (project.duration) {
              setVideoDuration(project.duration);
            }
            
            // Restore template/style/linebreak config if present; else set defaults and persist
            let restoredTemplateId = project.templateId;
            let restoredStyle = project.subtitleStyle;
            let restoredLinebreak = project.linebreakConfig;
            let restoredPerWord = project.perWordConfig;
            let needPersistDefaults = false;
            try {
              const { TEMPLATE_PRESETS, LINEBREAK_PRESETS, PER_WORD_PRESETS } = require('../templates');
              if (!restoredTemplateId) { restoredTemplateId = 'shortMinimal'; needPersistDefaults = true; }
              if (!restoredStyle) { restoredStyle = TEMPLATE_PRESETS['shortMinimal']; needPersistDefaults = true; }
              if (!restoredLinebreak) { restoredLinebreak = LINEBREAK_PRESETS['shortMinimal']; needPersistDefaults = true; }
              if (!restoredPerWord) { restoredPerWord = PER_WORD_PRESETS['shortMinimal']; needPersistDefaults = true; }
            } catch (e) {
              // Fallback defaults if templates module unavailable for some reason
              if (!restoredTemplateId) { restoredTemplateId = 'shortMinimal'; needPersistDefaults = true; }
              if (!restoredStyle) { restoredStyle = null; needPersistDefaults = true; }
              if (!restoredLinebreak) { restoredLinebreak = { minDuration: 1000, pauseThreshold: 400 }; needPersistDefaults = true; }
              if (!restoredPerWord) { restoredPerWord = { enabled: false, window: { pre: 0.1, post: 0.12 }, style: {}, animation: { type: 'fade', inMs: 120, outMs: 140 } }; needPersistDefaults = true; }
            }
            const restoredNormalizedLB = {
              ...(restoredLinebreak || {}),
              maxWordsPerSegment: (restoredLinebreak && (restoredLinebreak.maxWordsPerSegment ?? restoredLinebreak.targetWordsPerSegment)) ?? 8,
              targetWordsPerSegment: (restoredLinebreak && (restoredLinebreak.targetWordsPerSegment ?? restoredLinebreak.maxWordsPerSegment)) ?? 8,
            };
            setCurrentTemplateId(restoredTemplateId);
            setCurrentSubtitleStyle(restoredStyle || null);
            setCurrentLinebreakConfig(restoredNormalizedLB || null);
            setCurrentPerWordConfig(restoredPerWord || null);
            // If we have manual edits, prefer saved subtitles and skip re-break
            if (project.manualEdited && project.subtitles && project.subtitles.length > 0) {
              if (Array.isArray(project.baseWords) && project.baseWords.length) {
                baseWordsRef.current = project.baseWords;
              }
              setSubtitles(project.subtitles);
              setIsProcessing(false);
              console.log('✅ Loaded saved subtitles (manualEdited=true), skipped re-break.');
              // Ensure project's videoUri is durable; if content://, import and relink
              if (project.videoUri && String(project.videoUri).startsWith('content://')) {
                try {
                  const persistent = await MediaService.importVideoToAppStorage(project.videoUri, `${project.title || 'video'}.mp4`);
                  if (persistent && persistent !== project.videoUri) {
                    const fixed = { ...project, videoUri: persistent, updatedAt: new Date().toISOString() };
                    await StorageService.saveProject(fixed);
                    setCurrentProject(fixed);
                    console.log('� Project videoUri persisted to app storage');
                  }
                } catch (e) {
                  console.warn('⚠️ Failed to persist project videoUri, will try to play original');
                }
              }
              // If we had to set defaults, persist them
              if (needPersistDefaults) {
                try {
                  const defaulted = { ...project, templateId: restoredTemplateId, subtitleStyle: restoredStyle, linebreakConfig: restoredNormalizedLB, perWordConfig: restoredPerWord, subtitleScale, subtitlePosition, updatedAt: new Date().toISOString() };
                  await StorageService.saveProject(defaulted);
                  setCurrentProject(defaulted);
                } catch {}
              }
              return;
            }
            // Else: If we have baseWords and linebreak config, re-break
            if (project.baseWords && restoredLinebreak) {
              baseWordsRef.current = project.baseWords;
              try {
                const segs = smartLineBreakCompact(project.baseWords, restoredNormalizedLB);
                const processedSubtitles = segs.map((seg, idx) => ({
                  id: idx + 1,
                  start: (seg.start ?? 0) / 1000,
                  end: (seg.end ?? 0) / 1000,
                  text: seg.text,
                  confidence: 1,
                  // Include per-word timing if available
                  words: Array.isArray(seg.words)
                    ? seg.words.map(w => ({
                        text: w.text,
                        start: ((w.start ?? seg.start) ?? 0) / 1000,
                        end: ((w.end ?? w.start ?? seg.end) ?? 0) / 1000,
                      }))
                    : undefined,
                }));
                setSubtitles(processedSubtitles);
                setIsProcessing(false);
                console.log('✅ Loaded and re-broke subtitles with saved template:', processedSubtitles.length);
              } catch (e) {
                setSubtitles(project.subtitles || []);
                setIsProcessing(false);
                console.warn('Failed to re-break with saved template, fallback to saved subtitles.');
              }
              // Ensure project's videoUri is durable; if content://, import and relink
              if (project.videoUri && String(project.videoUri).startsWith('content://')) {
                try {
                  const persistent = await MediaService.importVideoToAppStorage(project.videoUri, `${project.title || 'video'}.mp4`);
                  if (persistent && persistent !== project.videoUri) {
                    const fixed = { ...project, videoUri: persistent, updatedAt: new Date().toISOString() };
                    await StorageService.saveProject(fixed);
                    setCurrentProject(fixed);
                    console.log('� Project videoUri persisted to app storage');
                  }
                } catch (e) {
                  console.warn('⚠️ Failed to persist project videoUri, will try to play original');
                }
              }
              // If we had to set defaults, persist them
              if (needPersistDefaults) {
                try {
                  const defaulted = { ...project, templateId: restoredTemplateId, subtitleStyle: restoredStyle, linebreakConfig: restoredNormalizedLB, perWordConfig: restoredPerWord, subtitleScale, subtitlePosition, updatedAt: new Date().toISOString() };
                  await StorageService.saveProject(defaulted);
                  setCurrentProject(defaulted);
                } catch {}
              }
              return;
            }
            // Fallback: load existing subtitles if present
            if (project.subtitles && project.subtitles.length > 0) {
              setSubtitles(project.subtitles);
              setIsProcessing(false);
              console.log('✅ Loaded existing subtitles:', project.subtitles.length, 'status:', project.status);
              // Persist defaults if missing
              if (needPersistDefaults) {
                try {
                  const defaulted = { ...project, templateId: restoredTemplateId, subtitleStyle: restoredStyle, linebreakConfig: restoredNormalizedLB, perWordConfig: restoredPerWord, subtitleScale, subtitlePosition, updatedAt: new Date().toISOString() };
                  await StorageService.saveProject(defaulted);
                  setCurrentProject(defaulted);
                } catch {}
              }
              // Ensure project's videoUri is durable; if content://, import and relink
              if (project.videoUri && String(project.videoUri).startsWith('content://')) {
                try {
                  const persistent = await MediaService.importVideoToAppStorage(project.videoUri, `${project.title || 'video'}.mp4`);
                  if (persistent && persistent !== project.videoUri) {
                    const fixed = { ...project, videoUri: persistent, updatedAt: new Date().toISOString() };
                    await StorageService.saveProject(fixed);
                    setCurrentProject(fixed);
                    console.log('� Project videoUri persisted to app storage');
                  }
                } catch (e) {
                  console.warn('⚠️ Failed to persist project videoUri, will try to play original');
                }
              }
              return;
            }
            
            // If project exists but no subtitles and status is completed - error state
            if (project.status === 'completed' && (!project.subtitles || project.subtitles.length === 0)) {
              setSubtitles([]);
              setIsProcessing(false);
              console.log('⚠️ Project marked completed but no subtitles found - data corruption?');
              return;
            }
            
            // Only process video if project exists but has no subtitles and is not in error state
            if (project.videoUri && (!project.subtitles || project.subtitles.length === 0) && project.status !== 'error') {
              console.log('🔄 Project exists but needs processing, status:', project.status);
              processVideo(project, { persistProcessing: true });
              return;
            }
            
            // If no videoUri in project or in error state
            if (!project.videoUri || project.status === 'error') {
              console.error('❌ Project in invalid state:', {
                hasVideoUri: !!project.videoUri,
                status: project.status
              });
              setIsProcessing(false);
              return;
            }
          }
        } catch (error) {
          console.error('Error loading project:', error);
        }
      }
      
      // Create new project or process video
      if (videoUri) {
        console.log('Creating new project with videoUri:', videoUri);
        // Normalize source: if still content://, import to app storage now
        let durableUri = videoUri;
        try {
          if (String(videoUri).startsWith('content://')) {
            durableUri = await MediaService.importVideoToAppStorage(videoUri, `${projectTitle}.mp4`);
          }
        } catch (e) {
          console.warn('⚠️ Failed to import initial video to app storage');
        }
        const newProject = {
          ...createProject(videoUri, {
            duration: videoDuration,
          }),
          title: stripExtension(projectTitle),
          videoUri: durableUri,
        };
  setCurrentProject(newProject);
        // Do NOT save initial project yet; only save after successful subtitles generation
        processVideo(newProject, { persistProcessing: false });
      } else {
        // No videoUri and no valid project - this shouldn't happen
        console.error('No videoUri or valid project found');
        setIsProcessing(false);
      }
    };
    
    initializeProject();
  }, [videoUri, projectId]);

  /**
   * Process video for subtitle generation
   */
  const processVideo = async (projectRef = currentProject, options = { persistProcessing: true }) => {
    const targetVideoUri = videoUri || (projectRef && projectRef.videoUri);
    console.log('🎬 Processing video:', targetVideoUri);
    
    if (!targetVideoUri) {
      console.error('❌ No video URI available for processing');
      setIsProcessing(false);
      return;
    }
    
    setIsProcessing(true);
    
    // Update project status to processing (for existing projects or when opted-in)
    if (projectRef && options?.persistProcessing) {
      try {
        const processingProject = {
          ...projectRef,
          status: 'processing',
          updatedAt: new Date().toISOString(),
        };
        await StorageService.saveProject(processingProject);
        setCurrentProject(processingProject);
        console.log('🔄 Project status updated to processing');
      } catch (error) {
        console.error('Error updating project status to processing:', error);
      }
    }
    
    try {
      // 1. Transcribe video to get Soniox-like response
      const result = await ASRService.transcribeFromVideo(
        targetVideoUri,
        {
          enableSpeakerDiarization: false,
          enableLanguageIdentification: true,
          languageHints: ['id'],
          context: 'Video content transcription for subtitle generation',
        },
        (prog) => setProgress(prog)
      );

    // 2. Preprocess tokens to words with timings
    const words = preprocessTranscription(result);
    console.log('Preprocessed words:', words);
    baseWordsRef.current = words;
      
      // 3. Break into subtitle segments with template linebreak config (use latest via refs)
      let linebreakConfig = linebreakConfigRef.current || null;
  const templateForProcess = templateIdRef.current || 'shortMinimal';
      if (!linebreakConfig && templateForProcess) {
        // fallback to template preset
        try {
          const { LINEBREAK_PRESETS } = require('../templates');
          linebreakConfig = LINEBREAK_PRESETS[templateForProcess] || LINEBREAK_PRESETS['shortMinimal'];
        } catch (e) {
          linebreakConfig = {
            minDuration: 1000,
            pauseThreshold: 400,
            joinShortPrev: true,
          };
        }
      }
      console.log('[EditorScreen] Processing with template:', templateForProcess, 'linebreak keys:', Object.keys(linebreakConfig||{}));
      const segments = smartLineBreakCompact(words, linebreakConfig || {
        minDuration: 1000,
        pauseThreshold: 400,
        joinShortPrev: true,
      });

      // 4. Set as subtitles for the editor (pastikan timing detik)
      if (segments && segments.length > 0) {
        const processedSubtitles = segments.map((seg, idx) => ({
          id: idx + 1,
          start: (seg.start ?? 0) / 1000, // ms to s
          end: (seg.end ?? 0) / 1000,
          text: seg.text,
          confidence: 1,
          // Include per-word timing for karaoke highlighting
          words: Array.isArray(seg.words)
            ? seg.words.map(w => ({
                text: w.text,
                start: ((w.start ?? seg.start) ?? 0) / 1000,
                end: ((w.end ?? w.start ?? seg.end) ?? 0) / 1000,
              }))
            : undefined,
        }));
        setSubtitles(processedSubtitles);
        // Ensure default template/style set on first process
        let templateToSave = templateForProcess;
        let styleToSave = currentSubtitleStyle;
        if (!templateToSave || !styleToSave) {
          try {
            const { TEMPLATE_PRESETS } = require('../templates');
            templateToSave = templateToSave || 'shortMinimal';
            styleToSave = styleToSave || TEMPLATE_PRESETS['shortMinimal'];
            setCurrentTemplateId(templateToSave);
            setCurrentSubtitleStyle(styleToSave);
          } catch {}
        }
        // Auto-save project with subtitles ONLY when successful
        if (projectRef && processedSubtitles.length > 0) {
          const updatedProject = {
            ...projectRef,
            subtitles: processedSubtitles,
            subtitleCount: processedSubtitles.length,
            status: 'completed',
            updatedAt: new Date().toISOString(),
            completedAt: new Date().toISOString(), // Track completion time
            templateId: templateToSave || 'shortMinimal',
            subtitleStyle: styleToSave || null,
            linebreakConfig: linebreakConfig,
            perWordConfig: currentPerWordConfig || null,
            baseWords: words,
            subtitleScale,
            subtitlePosition,
            manualEdited: false,
          };
          try {
            await StorageService.saveProject(updatedProject);
            setCurrentProject(updatedProject);
            console.log('✅ Project auto-saved with subtitles and template:', {
              id: updatedProject.id,
              subtitleCount: updatedProject.subtitleCount,
              status: updatedProject.status,
              templateId: updatedProject.templateId,
            });
          } catch (error) {
            console.error('❌ Error saving project with subtitles:', error);
          }
        }
      } else {
        setSubtitles([]);
      }
    } catch (err) {
      console.error('Video processing error:', err);
      Alert.alert('Gagal proses video', err.message);
      
      // Update project status to error
      if (currentProject) {
        try {
          await StorageService.saveProject({
            ...currentProject,
            status: 'error',
            error: err.message,
            updatedAt: new Date().toISOString(),
          });
        } catch (saveError) {
          console.error('Error saving project error status:', saveError);
        }
      }
    }
    setIsProcessing(false);
  };

  /**
   * Navigation Handlers
   */
  const handleBack = async () => {
    // Always persist latest template/style/linebreak/baseWords on exit
    if (currentProject) {
      try {
        // Cheap diff to detect text edits if manualEdited flag wasn't already set
        let editedManually = currentProject?.manualEdited === true || hasManualEdits === true;
        if (!editedManually && Array.isArray(currentProject?.subtitles) && Array.isArray(subtitles)) {
          if (currentProject.subtitles.length !== subtitles.length) editedManually = true;
          else {
            for (let i = 0; i < Math.min(subtitles.length, 5); i++) {
              if ((currentProject.subtitles[i]?.text || '') !== (subtitles[i]?.text || '')) { editedManually = true; break; }
            }
          }
        }
        const finalProject = {
          ...currentProject,
          subtitles,
          subtitleCount: subtitles.length,
          status: 'completed',
          updatedAt: new Date().toISOString(),
          title: projectTitle,
          templateId: currentTemplateId || currentProject.templateId || 'shortMinimal',
          subtitleStyle: currentSubtitleStyle || currentProject.subtitleStyle || null,
          linebreakConfig: currentLinebreakConfig || currentProject.linebreakConfig || null,
          perWordConfig: currentPerWordConfig || currentProject.perWordConfig || null,
          subtitleScale,
          subtitlePosition,
          baseWords: baseWordsRef.current && baseWordsRef.current.length ? baseWordsRef.current : currentProject.baseWords,
          manualEdited: editedManually,
          subtitlesEditedAt: editedManually ? new Date().toISOString() : (currentProject.subtitlesEditedAt || null),
        };
        await StorageService.saveProject(finalProject);
        setCurrentProject(finalProject);
        console.log('💾 Project force-saved before exit:', finalProject.id);
      } catch (error) {
        console.error('❌ Error force-saving project before exit:', error);
      }
    }
    
    navigation.goBack();
  };

  const handleExport = () => {
    const exportVideoUri = videoUri || (currentProject && currentProject.videoUri);
    console.log('Exporting with:', { subtitles: subtitles.length, videoUri: exportVideoUri });
    navigation.navigate('Export', { 
      subtitles, 
      videoUri: exportVideoUri,
      projectTitle,
    });
  };

  /**
   * Video Control Handlers
   */
  const handlePlayPause = React.useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  const handleSeek = React.useCallback((time) => {
      if (isNaN(time)) {
        console.warn('[EditorScreen] Ignoring seek to NaN');
        return;
      }
      const clamped = Math.max(0, Math.min(videoDuration || 0, time));
      console.log('[EditorScreen] Seeking to', clamped, 'requested', time, 'duration', videoDuration);
      setCurrentTime(clamped);
      // Update active subtitle id immediately on seek
      if (subtitles && subtitles.length) {
        // Find nearest segment containing or just after clamped
        let idx = subtitles.findIndex(s => clamped >= (s.start - 0.08) && clamped <= (s.end + 0.08));
        if (idx < 0) {
          for (let i = 0; i < subtitles.length; i++) {
            if (clamped <= subtitles[i].start + 0.18) { idx = i; break; }
          }
          if (idx < 0) idx = subtitles.length - 1;
        }
        currentSubtitleIndexRef.current = idx;
        setCurrentSubtitleId(subtitles[idx]?.id ?? null);
        // Compute active word index for the selected subtitle at clamped time
        const pw = currentPerWordConfig || {};
        const pre = Math.max(0, parseFloat(pw?.window?.pre ?? 0));
        const post = Math.max(0, parseFloat(pw?.window?.post ?? 0));
        const seg = subtitles[idx];
        let wIdx = -1;
        if (seg && Array.isArray(seg.words)) {
          for (let i = 0; i < seg.words.length; i++) {
            const w = seg.words[i];
            if (typeof w.start === 'number' && typeof w.end === 'number') {
              const t0 = w.start - pre;
              const t1 = w.end + post;
              if (clamped >= t0 && clamped < t1) { wIdx = i; break; }
            }
          }
        }
        setActiveWordIndex(wIdx);
      } else {
        currentSubtitleIndexRef.current = -1;
        setCurrentSubtitleId(null);
        setActiveWordIndex(-1);
      }
      // Suppress onProgress updates for a short window to let player settle
      seekSuppressRef.current = Date.now() + 350; // ms
      if (videoRef.current && typeof videoRef.current.seek === 'function') {
        try {
          videoRef.current.seek(clamped);
        } catch (e) {
          console.warn('[EditorScreen] videoRef.seek failed', e);
        }
      } else {
        console.warn('[EditorScreen] videoRef not ready for seek');
      }
  }, [videoDuration, subtitles]);

  const handleRestart = React.useCallback(() => {
    handleSeek(0);
    setIsPlaying(true);
  }, [handleSeek]);

  const handleVideoLoad = async (data) => {
    setVideoDuration(data.duration);
    setVideoDimensions({
      width: data.naturalSize.width,
      height: data.naturalSize.height
    });
    // Persist duration to project if missing or changed
    try {
      if (currentProject && (typeof currentProject.duration !== 'number' || Math.abs((currentProject.duration || 0) - (data.duration || 0)) >= 0.5)) {
        const updatedProject = { ...currentProject, duration: data.duration, updatedAt: new Date().toISOString() };
        await StorageService.saveProject(updatedProject);
        setCurrentProject(updatedProject);
        console.log('⏱️ Duration saved to project:', data.duration);
      }
    } catch (e) {
      console.warn('Failed to persist duration:', e?.message || e);
    }
    
    // If project uri is content:// as a fallback, import now
    try {
      const rawPath = (videoUri || currentProject?.videoUri);
      if (rawPath && String(rawPath).startsWith('content://')) {
        const persistent = await MediaService.importVideoToAppStorage(rawPath, `${currentProject?.title || 'video'}.mp4`);
        if (persistent && currentProject) {
          const updatedProject = { ...currentProject, videoUri: persistent, updatedAt: new Date().toISOString() };
          await StorageService.saveProject(updatedProject);
          setCurrentProject(updatedProject);
          console.log('📦 Project videoUri updated to persistent file path on load');
        }
      }
    } catch (copyErr) {
      console.warn('⚠️ Persisting content URI on load failed:', copyErr?.message || copyErr);
    }

    // Generate thumbnail if we have a current project and no thumbnail yet
    if (currentProject && !currentProject.thumbnail) {
      try {
        const rawPath = (currentProject.videoUri || videoUri);
        // Only attempt for file paths (not content://)
        if (rawPath && (rawPath.startsWith('file://') || rawPath.startsWith('/') || /^[A-Za-z]:\\/.test(rawPath))) {
          const videoPath = rawPath;
          console.log('🎬 Generating thumbnail for project:', currentProject.id);
          const thumbnailPath = await VideoThumbnailGenerator.generateThumbnail(videoPath, 2); // Capture at 2 seconds
          
          if (thumbnailPath) {
            const updatedProject = {
              ...currentProject,
              thumbnail: thumbnailPath,
              updatedAt: new Date().toISOString(),
            };
            
            await StorageService.saveProject(updatedProject);
            setCurrentProject(updatedProject);
            console.log('✅ Thumbnail saved to project:', thumbnailPath);
          }
        } else {
          console.log('🎬 Skipping thumbnail generation: videoUri is not a file path', rawPath);
        }
      } catch (error) {
        console.error('❌ Error generating thumbnail:', error);
      }
    }
  };

  // Throttle progress updates conservatively to keep highlight realtime
  const lastProgressRef = React.useRef(0);
  const lastDisplayRef = React.useRef(0);
  const handleVideoProgress = (data) => {
    if (Date.now() < seekSuppressRef.current) return; // ignore interim frames after seek
    const t = data.currentTime || 0;
    // Update active subtitle id/index with minimal work
    const idxRef = currentSubtitleIndexRef.current;
    const overlapBefore = 0.08;
    const overlapAfter = 0.08;
    const withinRef = (i) => i >= 0 && i < (subtitles?.length || 0) && t >= (subtitles[i].start - overlapBefore) && t <= (subtitles[i].end + overlapAfter);
    let newIdx = idxRef;
    if (subtitles && subtitles.length) {
      if (!(withinRef(idxRef))) {
        // Try move forward/backward by one step first
        if (idxRef >= 0 && t > (subtitles[idxRef]?.end ?? -Infinity) && idxRef + 1 < subtitles.length && withinRef(idxRef + 1)) {
          newIdx = idxRef + 1;
        } else if (idxRef >= 0 && t < (subtitles[idxRef]?.start ?? Infinity) && idxRef - 1 >= 0 && withinRef(idxRef - 1)) {
          newIdx = idxRef - 1;
        } else {
          // Fallback: binary search by time
          let lo = 0, hi = subtitles.length - 1, mid;
          while (lo <= hi) {
            mid = (lo + hi) >> 1;
            if (t < subtitles[mid].start) hi = mid - 1;
            else if (t > subtitles[mid].end) lo = mid + 1;
            else { newIdx = mid; break; }
          }
          if (newIdx === idxRef) {
            // if not found inside, pick nearest future index
            newIdx = Math.min(lo, subtitles.length - 1);
          }
        }
      }
      if (newIdx !== idxRef) {
        currentSubtitleIndexRef.current = newIdx;
        setCurrentSubtitleId(subtitles[newIdx]?.id ?? null);
      }
    }

    // Decimate display time updates lightly (>= ~16ms) to align with 60fps without rounding
    if (Math.abs(t - lastDisplayRef.current) >= 0.016) {
      lastDisplayRef.current = t;
      setCurrentTime(t);
    }

    // Update active word index within current subtitle
    const segIdx = currentSubtitleIndexRef.current;
    const seg = (subtitles && segIdx >= 0) ? subtitles[segIdx] : null;
    const pw = currentPerWordConfig || {};
    const pre = Math.max(0, parseFloat(pw?.window?.pre ?? 0));
    const post = Math.max(0, parseFloat(pw?.window?.post ?? 0));
    let wIdx = -1;
    if (seg && Array.isArray(seg.words)) {
      // Fast path: maintain previous active if still within
      const prev = activeWordIndex;
      if (prev >= 0 && prev < seg.words.length) {
        const w = seg.words[prev];
        if (typeof w.start === 'number' && typeof w.end === 'number') {
          if (t >= (w.start - pre) && t < (w.end + post)) {
            wIdx = prev;
          }
        }
      }
      if (wIdx === -1) {
        for (let i = 0; i < seg.words.length; i++) {
          const w = seg.words[i];
          if (typeof w.start === 'number' && typeof w.end === 'number') {
            if (t >= (w.start - pre) && t < (w.end + post)) { wIdx = i; break; }
          }
        }
      }
    }
    if (wIdx !== activeWordIndex) {
      setActiveWordIndex(wIdx);
    }

    // Gate the progress re-entrancy as well
    lastProgressRef.current = t;
  };

  const handleVideoEnd = () => {
    setIsPlaying(false);
  };

  /**
   * Subtitle Management
   */
  const handleSubtitleTap = React.useCallback((subtitle) => {
    handleSeek(subtitle.start);
  }, [handleSeek]);

  const handleSubtitleEdit = async (updatedSubtitle) => {
    const updatedSubtitles = subtitles.map(sub => {
      if (sub.id !== updatedSubtitle.id) return sub;
      const next = { ...sub, text: updatedSubtitle.text, start: updatedSubtitle.start, end: updatedSubtitle.end };
      const tokens = String(next.text || '').trim().split(/\s+/).filter(Boolean);
      const segStart = next.start;
      const segEnd = next.end;
      const oldWords = Array.isArray(next.words) ? next.words : [];
      if (tokens.length === 0) {
        next.words = undefined;
      } else if (oldWords.length > 0 && oldWords.length === tokens.length) {
        next.words = oldWords.map((w, i) => ({ text: tokens[i], start: w.start, end: w.end }));
      } else {
        const N = tokens.length;
        const dur = Math.max(0, (segEnd - segStart));
        next.words = tokens.map((t, i) => {
          const t0 = segStart + (dur * i) / N;
          const t1 = segStart + (dur * (i + 1)) / N;
          return { text: t, start: t0, end: t1 };
        });
      }
      return next;
    });
    
    setSubtitles(updatedSubtitles);
    setHasManualEdits(true);
    
    // Auto-save project changes
    if (currentProject) {
      try {
        const updatedProject = {
          ...currentProject,
          subtitles: updatedSubtitles,
          updatedAt: new Date().toISOString(),
          templateId: currentTemplateId || currentProject.templateId || 'shortMinimal',
          subtitleStyle: currentSubtitleStyle || currentProject.subtitleStyle || null,
          linebreakConfig: currentLinebreakConfig || currentProject.linebreakConfig || null,
          perWordConfig: currentPerWordConfig || currentProject.perWordConfig || null,
          subtitleScale,
          subtitlePosition,
          baseWords: baseWordsRef.current && baseWordsRef.current.length ? baseWordsRef.current : currentProject.baseWords,
          manualEdited: true,
          subtitlesEditedAt: new Date().toISOString(),
        };
        
        await StorageService.saveProject(updatedProject);
        setCurrentProject(updatedProject);
        console.log('💾 Project auto-saved after subtitle edit:', updatedSubtitle.id);
      } catch (error) {
        console.error('❌ Error auto-saving project:', error);
      }
    }
  };

  /**
   * Template + Style Integration
   */
  const handleTemplateSelect = React.useCallback(async (templateApplyResult) => {
    // templateApplyResult: { templateId, style, linebreak }
    if (!templateApplyResult) return;
    const { templateId, style, linebreak, perWord } = templateApplyResult;
    const normalizedLB = {
      ...(linebreak || {}),
      maxWordsPerSegment: (linebreak && (linebreak.maxWordsPerSegment ?? linebreak.targetWordsPerSegment)) ?? 8,
      targetWordsPerSegment: (linebreak && (linebreak.targetWordsPerSegment ?? linebreak.maxWordsPerSegment)) ?? 8,
    };
    // Batch updates to avoid intermediate renders using stale values
    if (React.startTransition) {
      React.startTransition(() => {
        setCurrentTemplateId(templateId);
        setCurrentSubtitleStyle(style);
        setCurrentLinebreakConfig(normalizedLB);
        setCurrentPerWordConfig(perWord || null);
      });
    } else {
      setCurrentTemplateId(templateId);
      setCurrentSubtitleStyle(style);
      setCurrentLinebreakConfig(normalizedLB);
      setCurrentPerWordConfig(perWord || null);
    }
    console.log('[TemplateSelect] Applied template:', templateId, 'maxWords:', normalizedLB.maxWordsPerSegment, 'target:', normalizedLB.targetWordsPerSegment);
    
    // Determine source words for re-breaking
    let words = [];
    let preserveManualEdits = hasManualEdits || (currentProject && currentProject.manualEdited);
    
    if (preserveManualEdits && Array.isArray(subtitles) && subtitles.length > 0) {
      // If user has made manual edits, derive words from edited subtitles
      const collected = [];
      for (const seg of subtitles) {
        if (Array.isArray(seg.words)) {
          for (const w of seg.words) {
            if (w && typeof w.text === 'string') {
              collected.push({ word: w.text, start: Math.round((w.start ?? seg.start ?? 0) * 1000), end: Math.round((w.end ?? w.start ?? seg.end ?? 0) * 1000) });
            }
          }
        } else if (typeof seg.text === 'string') {
          // Split seg.text and bucket evenly in ms
          const tokens = seg.text.trim().split(/\s+/).filter(Boolean);
          const s0 = Math.round((seg.start || 0) * 1000);
          const s1 = Math.round((seg.end || seg.start || 0) * 1000);
          const dur = Math.max(0, s1 - s0);
          const N = Math.max(1, tokens.length);
          tokens.forEach((t, i) => {
            const t0 = s0 + Math.floor((dur * i) / N);
            const t1 = s0 + Math.floor((dur * (i + 1)) / N);
            collected.push({ word: t, start: t0, end: t1 });
          });
        }
      }
      if (collected.length) words = collected;
    } else {
      // Use original base words from ASR
      words = baseWordsRef.current || [];
    }
    
    // Re-break only if we have words
    if (words.length > 0) {
      try {
        const segs = smartLineBreakCompact(words, normalizedLB || {});
        const processedSubtitles = segs.map((seg, idx) => ({
          id: idx + 1,
          start: (seg.start ?? 0) / 1000,
          end: (seg.end ?? 0) / 1000,
          text: seg.text,
          confidence: 1,
          words: Array.isArray(seg.words)
            ? seg.words.map(w => ({
                text: w.text,
                start: ((w.start ?? seg.start) ?? 0) / 1000,
                end: ((w.end ?? w.start ?? seg.end) ?? 0) / 1000,
              }))
            : undefined,
        }));
        setSubtitles(processedSubtitles);
        // Reset active subtitle based on currentTime
        if (processedSubtitles.length) {
          let idx = processedSubtitles.findIndex(s => currentTime >= (s.start - 0.08) && currentTime <= (s.end + 0.08));
          if (idx < 0) {
            for (let i = 0; i < processedSubtitles.length; i++) {
              if (currentTime <= processedSubtitles[i].start + 0.18) { idx = i; break; }
            }
            if (idx < 0) idx = processedSubtitles.length - 1;
          }
          currentSubtitleIndexRef.current = idx;
          setCurrentSubtitleId(processedSubtitles[idx]?.id ?? null);
        } else {
          currentSubtitleIndexRef.current = -1;
          setCurrentSubtitleId(null);
        }
        // Persist template/style/linebreak config and baseWords
        if (currentProject) {
          try {
            const updatedProject = {
              ...currentProject,
              templateId,
              subtitleStyle: style,
              linebreakConfig: normalizedLB,
              perWordConfig: perWord || null,
              baseWords: baseWordsRef.current && baseWordsRef.current.length ? baseWordsRef.current : currentProject.baseWords,
              subtitles: processedSubtitles,
              subtitleCount: processedSubtitles.length,
              updatedAt: new Date().toISOString(),
              subtitleScale,
              subtitlePosition,
              manualEdited: preserveManualEdits,
            };
            await StorageService.saveProject(updatedProject);
            setCurrentProject(updatedProject);
            console.log('💾 Project updated with new template/style/linebreak.');
          } catch (e) {
            console.warn('Failed to persist template/style/linebreak:', e);
          }
        }
      } catch (e) {
        console.warn('Re-break with template failed:', e);
      }
    } else {
      // No words available: still persist the selected template/style/linebreak
      if (currentProject) {
        try {
          const updatedProject = {
            ...currentProject,
            templateId,
            subtitleStyle: style,
            linebreakConfig: normalizedLB,
            perWordConfig: perWord || null,
            updatedAt: new Date().toISOString(),
            subtitleScale,
            subtitlePosition,
            manualEdited: preserveManualEdits,
          };
          await StorageService.saveProject(updatedProject);
          setCurrentProject(updatedProject);
          console.log('💾 Project updated with template/style (no re-break).');
        } catch (e) {
          console.warn('Failed to persist template/style without re-break:', e);
        }
      }
    }
  }, [currentTime, currentProject, hasManualEdits, subtitles]);

  const handleStyleChange = React.useCallback(async (stylePatch) => {
    const nextStyle = { ...(currentSubtitleStyle || {}), ...(stylePatch || {}) };
    setCurrentSubtitleStyle(nextStyle);
    // Persist style change
    if (currentProject) {
      try {
        const updatedProject = {
          ...currentProject,
          subtitleStyle: nextStyle,
          templateId: currentTemplateId || currentProject.templateId || 'shortMinimal',
          linebreakConfig: currentLinebreakConfig || currentProject.linebreakConfig || null,
          perWordConfig: currentPerWordConfig || currentProject.perWordConfig || null,
          subtitleScale,
          subtitlePosition,
          updatedAt: new Date().toISOString(),
          // Style change alone doesn't change manualEdited flag
        };
        await StorageService.saveProject(updatedProject);
        setCurrentProject(updatedProject);
        console.log('💾 Project updated with new style.');
      } catch (e) {
        console.warn('Failed to persist style change:', e);
      }
    }
  }, [currentProject, currentSubtitleStyle, currentTemplateId, currentLinebreakConfig]);

  // Ensure we persist on any navigation leave, including system back/gesture
  React.useEffect(() => {
    const saveOnExit = async () => {
      if (!currentProject) return;
      const now = Date.now();
      if (now - (lastExitSaveRef.current || 0) < 800) return; // debounce double save
      lastExitSaveRef.current = now;
      try {
        let editedManually = currentProject?.manualEdited === true || hasManualEdits === true;
        if (!editedManually && Array.isArray(currentProject?.subtitles) && Array.isArray(subtitles)) {
          if (currentProject.subtitles.length !== subtitles.length) editedManually = true;
          else {
            for (let i = 0; i < Math.min(subtitles.length, 5); i++) {
              if ((currentProject.subtitles[i]?.text || '') !== (subtitles[i]?.text || '')) { editedManually = true; break; }
            }
          }
        }
        const finalProject = {
          ...currentProject,
          subtitles,
          subtitleCount: subtitles.length,
          status: 'completed',
          updatedAt: new Date().toISOString(),
          title: projectTitle,
          templateId: currentTemplateId || currentProject.templateId || 'shortMinimal',
          subtitleStyle: currentSubtitleStyle || currentProject.subtitleStyle || null,
          linebreakConfig: currentLinebreakConfig || currentProject.linebreakConfig || null,
          perWordConfig: currentPerWordConfig || currentProject.perWordConfig || null,
          subtitleScale,
          subtitlePosition,
          baseWords: baseWordsRef.current && baseWordsRef.current.length ? baseWordsRef.current : currentProject.baseWords,
          manualEdited: editedManually,
          subtitlesEditedAt: editedManually ? new Date().toISOString() : (currentProject.subtitlesEditedAt || null),
        };
        await StorageService.saveProject(finalProject);
        setCurrentProject(finalProject);
        console.log('💾 Project auto-saved on navigation exit');
      } catch (e) {
        console.warn('Failed to save on navigation exit:', e);
      }
    };
    const handler = (e) => {
      e.preventDefault();
      (async () => {
        await saveOnExit();
        // After saving, proceed with the original action
        try { navigation.dispatch(e.data.action); } catch {}
      })();
    };
    const unsub = navigation.addListener('beforeRemove', handler);
    return () => {
      try { unsub && unsub(); } catch {}
    };
  }, [navigation, currentProject, subtitles, projectTitle, currentTemplateId, currentSubtitleStyle, currentLinebreakConfig, currentPerWordConfig, subtitleScale, subtitlePosition, hasManualEdits]);

  /**
   * Handle project title change
   */
  const handleTitleChange = async (newTitle) => {
    setProjectTitle(newTitle);
    
    if (currentProject) {
      try {
        const updatedProject = {
          ...currentProject,
          title: newTitle,
          updatedAt: new Date().toISOString(),
        };
        
        await StorageService.saveProject(updatedProject);
        setCurrentProject(updatedProject);
        console.log('Project title updated and saved');
      } catch (error) {
        console.error('Error saving project title:', error);
      }
    }
  };

  /**
   * Tampilan loading saat processing
   */
  if (isProcessing) {
    return (
      <View style={styles.processingContainer}>
        <Icon name="auto-fix-high" size={64} color={Colors.primary} />
        <Text style={styles.processingTitle}>Menganalisis Video...</Text>
        <Text style={styles.processingSubtitle}>
          AI sedang memproses audio dan membuat subtitle otomatis
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.processingNote}>
          {progress < 100
            ? `Proses ${progress}%...`
            : 'Selesai! Subtitle siap 🎉'}
        </Text>
      </View>
    );
  }

  /**
   * Render Main Editor Interface
   */
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Professional Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.headerButton}>
          <Icon name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.headerCenter} 
          onPress={() => setTitleEditVisible(true)}
        >
          <Text style={styles.headerTitle} numberOfLines={1}>
            {projectTitle}
          </Text>
          <Text style={styles.headerSubtitle}>
            {subtitles.length} segments • {formatTime(videoDuration)}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleExport} style={styles.exportButton}>
          <Icon name="file-download" size={18} color={Colors.textPrimary} />
          <Text style={styles.exportText}>Export</Text>
        </TouchableOpacity>
      </View>

      {/* Video Player with Dynamic Overlay */}
      <View style={styles.videoArea}>
{(videoUri || (currentProject && currentProject.videoUri)) ? (
        <VideoPlayer
          ref={videoRef}
          videoUri={videoUri || (currentProject && currentProject.videoUri)}
          isPlaying={isPlaying}
          onLoad={handleVideoLoad}
          onProgress={handleVideoProgress}
          onEnd={handleVideoEnd}
          activeWordIndex={activeWordIndex}
          currentSubtitle={currentSubtitle}
          subtitleStyle={currentSubtitleStyle}
          linebreakConfig={currentLinebreakConfig}
          currentTime={currentTime}
          perWordHighlightConfig={currentPerWordConfig}
          subtitlePosition={subtitlePosition}
          subtitleScale={subtitleScale}
          videoDimensions={videoDimensions}
        />
      ) : (
        <View style={styles.videoPlaceholder}>
          <Icon name="video-library" size={48} color={Colors.textMuted} />
          <Text style={styles.videoPlaceholderText}>Video tidak ditemukan</Text>
        </View>
      )}
      </View>

      {/* Professional Video Controls */}
      <VideoControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        videoDuration={videoDuration}
        onPlayPause={handlePlayPause}
        onSeek={handleSeek}
        onRestart={handleRestart}
        formatTime={formatTime}
      />

      {/* Tabbed Interface */}
      <TabContainer
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabs={tabs}
      >
        {activeTab === 'templates' && (
          <SubtitleTemplateTab
            subtitlePosition={subtitlePosition}
            subtitleScale={subtitleScale}
            onPositionChange={setSubtitlePosition}
            onScaleChange={setSubtitleScale}
            onTemplateSelect={handleTemplateSelect}
            onStyleChange={handleStyleChange}
            activeTemplateId={currentTemplateId}
            styleValue={currentSubtitleStyle}
            linebreakValue={currentLinebreakConfig}
            onLinebreakChange={handleLinebreakChange}
          />
        )}
        
        {activeTab === 'edit' && (
          <SubtitleEditTab
            subtitles={subtitles}
            currentSubtitleId={currentSubtitle?.id ?? currentSubtitleId}
            isActive={activeTab === 'edit'}
            centerTriggerKey={centerTriggerKey}
            isPlaying={isPlaying}
            onSubtitleTap={handleSubtitleTap}
            onSubtitleEdit={handleSubtitleEdit}
            formatTime={formatTime}
            onRequestPause={() => {
              if (isPlaying) setIsPlaying(false);
            }}
          />
        )}
      </TabContainer>

      {/* Title Edit Modal */}
      <Modal
        visible={titleEditVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setTitleEditVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.titleEditModal}>
            <Text style={styles.modalTitle}>Edit Judul Proyek</Text>
            <TextInput
              style={styles.titleInput}
              value={projectTitle}
              onChangeText={setProjectTitle}
              placeholder="Masukkan judul proyek"
              selectTextOnFocus={true}
              autoFocus={true}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => setTitleEditVisible(false)}
              >
                <Text style={styles.modalButtonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={() => {
                  handleTitleChange(projectTitle);
                  setTitleEditVisible(false);
                }}
              >
                <Text style={styles.saveButtonText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

/**
 * Professional SaaS UI Styles
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  
  // Processing Screen
  processingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.xl,
  },
  processingTitle: {
    ...TextStyles.h2,
    color: Colors.textPrimary,
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  processingSubtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl * 2,
    lineHeight: 22,
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: Colors.surface,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  processingNote: {
    ...TextStyles.body,
    color: Colors.textMuted,
    textAlign: 'center',
    fontWeight: '500',
  },
  
  // Professional Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerButton: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.background,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
  },
  headerTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  headerSubtitle: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  exportText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Video Area
  videoArea: {
    height: height * 0.36,
    margin: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  videoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
  },
  videoPlaceholderText: {
    ...TextStyles.body,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
  },
  
  // Title Edit Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleEditModal: {
    backgroundColor: Colors.background,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    width: width * 0.85,
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  modalTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'center',
    fontWeight: '600',
  },
  titleInput: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 16,
    marginBottom: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modalButtonText: {
    ...TextStyles.button,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  saveButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
});

export default EditorScreen;
