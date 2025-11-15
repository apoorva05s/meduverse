# Sketchfab 3D Model Integration - Documentation

## Overview

This document describes the integration of 7 Sketchfab 3D anatomical models into the "Clinical Correlations" subsection of the Anatomy section. The implementation provides both API-driven (preferred) and static fallback options for reliable model loading.

## Features

- ✅ 7 Interactive Sketchfab 3D models (Heart, Nervous System, Ear, Lungs, Eye, Brain, Skull)
- ✅ Responsive design with 16:9 aspect ratio
- ✅ Lazy loading using IntersectionObserver
- ✅ Security: Sandboxed iframes with minimal permissions
- ✅ Fallback UI if embed fails
- ✅ Static data fallback if API unavailable
- ✅ Accessibility: ARIA labels and keyboard navigation support

## Architecture

### Backend

**Endpoint:** `GET /api/anatomy/sketchfab-models`

**File:** `backend/routers/anatomy_sketchfab.py`

Returns JSON array of model metadata:
```json
[
  {
    "id": "heart",
    "name": "Realistic Human Heart",
    "title": "Realistic Human Heart",
    "author": "neshallads",
    "sketchfabUrl": "https://sketchfab.com/3d-models/...",
    "embedSrc": "https://sketchfab.com/models/.../embed",
    "system": "Cardiovascular"
  },
  ...
]
```

**Router Registration:** Added to `backend/main.py`:
```python
app.include_router(anatomy_sketchfab.router, prefix="/api", tags=["Sketchfab Models"])
```

### Frontend

**Component:** `UI:UX/src/components/AnatomyClinicalModels.tsx`

**Static Fallback:** `UI:UX/src/data/anatomyModels.ts`

**Integration:** `UI:UX/src/components/AnatomyPage.tsx` (Clinical Correlations tab)

**API Client:** `UI:UX/src/services/api.ts` - `getAnatomyModels()` method

**CSS:** `UI:UX/src/index.css` - Responsive embed wrapper styles

## Implementation Details

### Security

1. **Sandboxed Iframes:**
   - `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"`
   - Minimal permissions for Sketchfab functionality

2. **Content Security Policy (CSP):**
   - If CSP headers exist, ensure they allow:
     ```
     frame-src https://sketchfab.com https://*.sketchfab.com;
     ```

3. **No Inline Scripts:**
   - All iframes use programmatic creation
   - No `dangerouslySetInnerHTML` with user input

### Performance

1. **Lazy Loading:**
   - IntersectionObserver with 50px root margin
   - Iframes only load when entering viewport
   - Placeholder shown until visible

2. **Responsive Design:**
   - CSS maintains 16:9 aspect ratio
   - Works on mobile, tablet, desktop
   - Grid layout: 1 column (mobile) → 2 columns (desktop)

### Accessibility

1. **ARIA Labels:**
   - Each iframe has `title` and `aria-label` attributes
   - Screen reader friendly

2. **Keyboard Navigation:**
   - All links are keyboard accessible
   - Focus indicators visible

3. **Fallback Text:**
   - Credit links always visible
   - Direct Sketchfab links if embed fails

## Models Included

1. **Heart** - Realistic Human Heart (neshallads)
2. **Nervous System** - NervousSystem100 (DendiExpress)
3. **Ear** - Anatomi Telinga (Umar Faruq)
4. **Lungs** - Struktur Paru-Paru Manusia 3D Model (Fadilah Putri P.)
5. **Eye** - Anatomical Eye ball (assetfactory)
6. **Brain** - Cerebellum (arloopa)
7. **Skull** - Skull (Arrangemonk)

## File Structure

```
backend/
  routers/
    anatomy_sketchfab.py          # Backend API endpoint
  main.py                         # Router registration

UI:UX/
  src/
    components/
      AnatomyClinicalModels.tsx   # Main component
      AnatomyPage.tsx              # Integration point
    data/
      anatomyModels.ts            # Static fallback data
    services/
      api.ts                      # API client method
    index.css                     # Responsive CSS styles
```

## Testing Checklist

### Manual Testing

- [ ] Navigate to Anatomy → Clinical Correlations tab
- [ ] Verify all 7 models load and are interactive
- [ ] Test responsive design (mobile/tablet/desktop)
- [ ] Verify lazy loading (scroll to bottom, check Network tab)
- [ ] Test fallback UI (disable network, check error handling)
- [ ] Verify credit links open in new tab
- [ ] Test keyboard navigation
- [ ] Check browser console for errors

### API Testing

```bash
# Test endpoint
curl http://localhost:8000/api/anatomy/sketchfab-models

# Expected: JSON array with 7 models
```

### Cross-Browser Testing

- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

## Adding New Models

### Backend (API-driven)

Edit `backend/routers/anatomy_sketchfab.py`:
```python
{
    "id": "new-model-id",
    "name": "Model Name",
    "title": "Model Title",
    "author": "Author Name",
    "sketchfabUrl": "https://sketchfab.com/3d-models/...",
    "embedSrc": "https://sketchfab.com/models/.../embed",
    "system": "System Name"
}
```

### Frontend (Static Fallback)

Edit `UI:UX/src/data/anatomyModels.ts`:
```typescript
{
  id: "new-model-id",
  name: "Model Name",
  // ... same structure as backend
}
```

## Troubleshooting

### Models Not Loading

1. **Check API endpoint:**
   ```bash
   curl http://localhost:8000/api/anatomy/sketchfab-models
   ```

2. **Check browser console:**
   - Network tab for failed requests
   - Console for JavaScript errors

3. **Check CSP headers:**
   - Ensure `frame-src` allows `https://sketchfab.com`

4. **Verify iframe sandbox:**
   - Check browser console for sandbox violations

### Fallback Not Working

1. **Verify static data file:**
   - Check `UI:UX/src/data/anatomyModels.ts` exists
   - Verify export is correct

2. **Check component error handling:**
   - Component should fallback to static data on API error

## Performance Metrics

- **Initial Load:** Models load on-demand (lazy)
- **Viewport Entry:** ~50px before entering viewport
- **Network:** Only loads when visible
- **Bundle Size:** Static data ~2KB, component ~5KB

## Security Considerations

1. **Iframe Sandbox:** Restricts iframe capabilities
2. **No User Input:** All embed URLs are from trusted source
3. **HTTPS Only:** All Sketchfab URLs use HTTPS
4. **CSP Compliance:** Works with strict CSP policies

## Future Enhancements

- [ ] Add model categories/filtering
- [ ] Add search functionality
- [ ] Add favorites/bookmarks
- [ ] Add model annotations
- [ ] Add model comparison view
- [ ] Add fullscreen mode
- [ ] Add model download links

## Support

For issues or questions:
1. Check browser console for errors
2. Verify API endpoint is accessible
3. Check network connectivity
4. Review this documentation

## Changelog

### v1.0.0 (Initial Implementation)
- Added 7 Sketchfab models
- Implemented lazy loading
- Added responsive design
- Added fallback mechanisms
- Added security sandboxing

