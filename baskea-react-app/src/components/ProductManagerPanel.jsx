import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Image as ImageIcon,
  Star,
  X,
  Search,
  Package,
  Gift,
  Loader2,
  CheckCircle2,
  Database,
  Link as LinkIcon
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

const HAMPER_CATEGORIES = [
  'Festive',
  'Birthday',
  'Wedding & Trousseau',
  'Corporate Gifting',
  'Wellness & Self-Care',
  'Gourmet & Artisanal'
];

const GRADIENT_PRESETS = [
  { label: 'Báskea Emerald', value: 'from-[#1B3B2B] via-[#274E3A] to-[#3A6850]', accent: '#C5A059' },
  { label: 'Royal Burgundy', value: 'from-[#6B2D3E] via-[#8E3F54] to-[#B0576E]', accent: '#F7E7CE' },
  { label: 'Midnight Coffee', value: 'from-[#23201E] via-[#3A312B] to-[#56473D]', accent: '#D8B470' },
  { label: 'Heritage Brass', value: 'from-[#4A3520] via-[#6E4F2F] to-[#966D42]', accent: '#F3DFB9' },
  { label: 'Botanical Sage', value: 'from-[#3D4E42] via-[#556B5B] to-[#748C7A]', accent: '#FAF7F2' },
  { label: 'Executive Navy', value: 'from-[#172A3A] via-[#243E54] to-[#365975]', accent: '#E5C687' }
];

const DEFAULT_SPECS = [
  { label: 'Dimensions', value: '' },
  { label: 'Material', value: '' },
  { label: 'Finish & Closure', value: '' },
  { label: 'Ideal For', value: '' }
];

function compressImageFile(file, maxDimension = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function createEmptyForm(type = 'hamper') {
  const isBox = type === 'box';
  return {
    _id: null,
    isBoxOnly: isBox,
    name: '',
    tagline: '',
    description: '',
    price: '',
    originalPrice: '',
    category: isBox ? 'Trunks & Baskets' : 'Festive',
    badge: isBox ? 'Artisanal Box' : 'New Arrival',
    weight: isBox ? '13" × 9" × 4.5"' : '1.5 kg',
    inStock: true,
    images: [],
    accentGradient: GRADIENT_PRESETS[0].value,
    iconAccent: GRADIENT_PRESETS[0].accent,
    contents: isBox ? [] : [''],
    specs: isBox ? DEFAULT_SPECS.map((s) => ({ ...s })) : []
  };
}

export default function ProductManagerPanel({
  products = [],
  isUsingDefaultCatalog,
  onSeedDefaultProducts,
  onSaveProduct,
  onDeleteProduct,
  onToggleStock
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'HAMPER' | 'BOX'
  const [isSeeding, setIsSeeding] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState(() => createEmptyForm('hamper'));
  const [urlInput, setUrlInput] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (typeFilter === 'HAMPER' && p.isBoxOnly) return false;
      if (typeFilter === 'BOX' && !p.isBoxOnly) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.tagline || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, typeFilter]);

  const openCreateModal = (type = 'hamper') => {
    setForm(createEmptyForm(type));
    setUrlInput('');
    setFormError('');
    setEditorOpen(true);
  };

  const openEditModal = (product) => {
    const isBox = Boolean(product.isBoxOnly || product.category === 'Trunks & Baskets');
    setForm({
      _id: product._id || product.id,
      slugId: product.slugId || product.id,
      isBoxOnly: isBox,
      name: product.name || '',
      tagline: product.tagline || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      originalPrice: String(product.originalPrice ?? product.price ?? ''),
      category: isBox
        ? 'Trunks & Baskets'
        : HAMPER_CATEGORIES.includes(product.category)
          ? product.category
          : product.category === 'Festive & Diwali'
            ? 'Festive'
            : product.category === 'Birthday & Anniversary'
              ? 'Birthday'
              : product.category === 'Corporate Luxe'
                ? 'Corporate Gifting'
                : 'Festive',
      badge: product.badge || '',
      weight: product.weight || '',
      inStock: product.inStock !== false,
      images: Array.isArray(product.images) ? [...product.images] : [],
      accentGradient: product.accentGradient || GRADIENT_PRESETS[0].value,
      iconAccent: product.iconAccent || GRADIENT_PRESETS[0].accent,
      contents: isBox
        ? []
        : Array.isArray(product.contents) && product.contents.length > 0
          ? [...product.contents]
          : [''],
      specs: isBox
        ? Array.isArray(product.specs) && product.specs.length > 0
          ? product.specs.map((s) => ({ label: s.label || '', value: s.value || '' }))
          : DEFAULT_SPECS.map((s) => ({ ...s }))
        : []
    });
    setUrlInput('');
    setFormError('');
    setEditorOpen(true);
  };

  const handleSeedClick = async () => {
    if (!onSeedDefaultProducts) return;
    setIsSeeding(true);
    try {
      await onSeedDefaultProducts();
    } finally {
      setIsSeeding(false);
    }
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = 4 - form.images.length;
    if (remainingSlots <= 0) {
      setFormError('Maximum 4 photos per product. Remove one to add another.');
      return;
    }

    setFormError('');
    setIsCompressing(true);
    try {
      const selected = files.slice(0, remainingSlots);
      const compressed = [];
      for (const f of selected) {
        if (!f.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(f);
        compressed.push(dataUrl);
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...compressed].slice(0, 4)
      }));
    } catch (err) {
      setFormError(err.message || 'Could not process image file.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleAddImageUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
      setFormError('Image URL must start with https:// or /');
      return;
    }
    if (form.images.length >= 4) {
      setFormError('Maximum 4 photos per product.');
      return;
    }
    setFormError('');
    setForm((prev) => ({ ...prev, images: [...prev.images, clean] }));
    setUrlInput('');
  };

  const makeCoverImage = (idx) => {
    if (idx === 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return { ...prev, images: next };
    });
  };

  const removeImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx)
    }));
  };

  const switchProductType = (nextIsBox) => {
    setForm((prev) => ({
      ...prev,
      isBoxOnly: nextIsBox,
      category: nextIsBox ? 'Trunks & Baskets' : 'Festive',
      weight: prev.weight || (nextIsBox ? '13" × 9" × 4.5"' : '1.5 kg'),
      contents: nextIsBox ? [] : prev.contents.length > 0 ? prev.contents : [''],
      specs: nextIsBox
        ? prev.specs.length > 0
          ? prev.specs
          : DEFAULT_SPECS.map((s) => ({ ...s }))
        : []
    }));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    const priceNum = Number(form.price);
    const mrpNum = form.originalPrice ? Number(form.originalPrice) : priceNum;

    if (!form.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setFormError('Please enter a valid selling price.');
      return;
    }

    const cleanContents = form.isBoxOnly
      ? []
      : form.contents.map((c) => c.trim()).filter(Boolean);
    if (!form.isBoxOnly && cleanContents.length === 0) {
      setFormError('Add at least 1 included item for a gift hamper.');
      return;
    }

    const cleanSpecs = form.isBoxOnly
      ? form.specs
          .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
          .filter((s) => s.label && s.value)
      : [];

    setIsSaving(true);
    try {
      const ok = await onSaveProduct({
        ...form,
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        price: priceNum,
        originalPrice: Number.isFinite(mrpNum) && mrpNum >= priceNum ? mrpNum : priceNum,
        contents: cleanContents,
        specs: cleanSpecs
      });
      if (ok) {
        setEditorOpen(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !onDeleteProduct) return;
    setIsDeleting(true);
    try {
      const ok = await onDeleteProduct(deleteTarget._id || deleteTarget.id, deleteTarget.name);
      if (ok) setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Default Catalog Import Notice */}
      {isUsingDefaultCatalog && (
        <div className="bg-[#FAF7F2] border border-[#C5A059] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E6D2F]">
              <Database className="w-4 h-4" />
              One-Click Setup Ready
            </div>
            <h3 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
              Import Your 15 Existing Products into Product Manager
            </h3>
            <p className="text-xs text-[#5A5F5C] max-w-2xl">
              Your storefront is currently showing the built-in starter catalog (9 hampers &amp; 6
              Trunks &amp; Baskets). Click below to load them into MongoDB so you can upload real
              product photos, edit prices/details, or add new items live!
            </p>
          </div>
          <button
            type="button"
            disabled={isSeeding}
            onClick={handleSeedClick}
            className="inline-flex items-center justify-center gap-2 bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] text-xs sm:text-sm font-bold px-5 py-3 rounded-xl transition shadow-md shrink-0"
          >
            {isSeeding ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#C5A059]" />
            )}
            {isSeeding ? 'Loading Catalog...' : 'Load Existing 15 Products'}
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E5DEC9] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-[#FAF7F2] border border-[#E2DAC6] rounded-xl px-3.5 py-2 w-full sm:w-64">
            <Search className="w-4 h-4 text-[#78756E] mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="bg-transparent text-xs sm:text-sm focus:outline-none w-full"
            />
          </div>

          <div className="inline-flex items-center gap-1.5">
            {[
              { id: 'ALL', label: `All (${products.length})` },
              { id: 'HAMPER', label: `Hampers (${products.filter((p) => !p.isBoxOnly).length})` },
              { id: 'BOX', label: `Trunks & Baskets (${products.filter((p) => p.isBoxOnly).length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  typeFilter === tab.id
                    ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                    : 'bg-[#F4EFE4] text-[#4E5350] hover:bg-[#E7DEC9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreateModal('hamper')}
            className="inline-flex items-center gap-1.5 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#C5A059]" />
            Add Gift Hamper
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('box')}
            className="inline-flex items-center gap-1.5 bg-[#F4EFE4] hover:bg-[#EAE1CE] text-[#1B3B2B] border border-[#C5A059]/70 text-xs font-bold px-4 py-2.5 rounded-xl transition"
          >
            <Package className="w-4 h-4 text-[#8E6D2F]" />
            Add Trunk / Basket
          </button>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-12 text-center space-y-3">
          <ImageIcon className="w-10 h-10 text-[#C5A059] mx-auto" />
          <h3 className="font-serif-editorial text-2xl font-bold text-[#1B3B2B]">
            No Products Found
          </h3>
          <p className="text-xs sm:text-sm text-[#5A5F5C] max-w-md mx-auto">
            {isUsingDefaultCatalog
              ? 'Click "Load Existing 15 Products" above to import your starter catalog, or add your first custom product.'
              : 'Try a different search filter or click "Add Gift Hamper" / "Add Trunk / Basket" above.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((item) => {
            const coverImg = item.images?.[0];
            const isSavedInDb = Boolean(item._id);
            return (
              <div
                key={item._id || item.id}
                className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`relative h-44 ${
                      coverImg ? 'bg-[#152D21]' : `bg-gradient-to-br ${item.accentGradient}`
                    } overflow-hidden flex items-center justify-center`}
                  >
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center text-white/85 space-y-1">
                        {item.isBoxOnly ? (
                          <Package className="w-10 h-10 mx-auto text-[#C5A059]" />
                        ) : (
                          <Gift className="w-10 h-10 mx-auto text-[#C5A059]" />
                        )}
                        <span className="text-[11px] block">No photo uploaded yet</span>
                      </div>
                    )}

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="bg-[#FAF7F2]/95 text-[#1B3B2B] text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                        {item.category}
                      </span>
                      {item.images?.length > 0 && (
                        <span className="bg-black/65 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                          {item.images.length} photo{item.images.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    {item.inStock === false && (
                      <span className="absolute top-3 right-3 bg-rose-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        Out of Stock
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h4 className="font-serif-editorial text-lg font-bold text-[#1B3B2B] leading-snug">
                      {item.name}
                    </h4>
                    <p className="text-xs text-[#6E7370] line-clamp-2">{item.tagline}</p>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-base font-bold text-[#1B3B2B]">
                        {formatINR(item.price)}
                      </span>
                      {item.originalPrice > item.price && (
                        <span className="text-xs text-[#8D8980] line-through">
                          {formatINR(item.originalPrice)}
                        </span>
                      )}
                      {item.weight && (
                        <span className="text-[11px] text-[#8E6D2F] ml-auto font-medium">
                          {item.weight}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 bg-[#FAF7F2] border-t border-[#EFE8D8] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!isSavedInDb}
                    onClick={() => onToggleStock && onToggleStock(item)}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition disabled:opacity-50 ${
                      item.inStock !== false
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    {item.inStock !== false ? 'In Stock' : 'Out of Stock'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] transition"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#C5A059]" />
                      Edit / Photos
                    </button>
                    {isSavedInDb && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
                        title="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {editorOpen && (
        <div
          onClick={() => setEditorOpen(false)}
          className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F2] rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/60"
          >
            <div className="bg-[#152D21] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold">
                  Báskea Product Manager
                </span>
                <h3 className="font-serif-editorial text-2xl font-bold">
                  {form._id ? 'Edit Product & Photos' : 'Add New Product'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-full hover:bg-white/15 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 space-y-5 overflow-y-auto">
              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
                  {formError}
                </div>
              )}

              {/* Product Type Switcher */}
              <div className="grid grid-cols-2 bg-[#EFE9DC] p-1 rounded-full border border-[#DCD2BC]">
                <button
                  type="button"
                  onClick={() => switchProductType(false)}
                  className={`py-2 rounded-full text-xs font-bold transition ${
                    !form.isBoxOnly
                      ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                      : 'text-[#4F5451]'
                  }`}
                >
                  Curated Gift Hamper
                </button>
                <button
                  type="button"
                  onClick={() => switchProductType(true)}
                  className={`py-2 rounded-full text-xs font-bold transition ${
                    form.isBoxOnly
                      ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                      : 'text-[#4F5451]'
                  }`}
                >
                  Standalone Trunk / Basket
                </button>
              </div>

              {/* Photo Uploader */}
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B3B2B] block">
                      Product Photos ({form.images.length}/4)
                    </span>
                    <span className="text-[11px] text-[#6E7370]">
                      Upload directly from phone/PC (auto-optimized) or paste an image URL
                    </span>
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] cursor-pointer transition shadow-2xs">
                    {isCompressing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#C5A059]" />
                    )}
                    {isCompressing ? 'Optimizing...' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isCompressing || form.images.length >= 4}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Image URL quick paste */}
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center bg-[#FAF7F2] border border-[#D8CEB8] rounded-xl px-3">
                    <LinkIcon className="w-3.5 h-3.5 text-[#8A7142] mr-2 shrink-0" />
                    <input
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      className="bg-transparent text-xs py-2 focus:outline-none w-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3.5 py-2 rounded-xl bg-[#F4EFE4] hover:bg-[#EAE1CE] text-[#1B3B2B] text-xs font-bold transition"
                  >
                    Add URL
                  </button>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    {form.images.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative group rounded-xl overflow-hidden border border-[#D8CEB8] aspect-square bg-[#FAF7F2]"
                      >
                        <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                        {idx === 0 ? (
                          <span className="absolute top-1.5 left-1.5 bg-[#1B3B2B] text-[#C5A059] text-[9px] font-bold px-2 py-0.5 rounded-full">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => makeCoverImage(idx)}
                            className="absolute bottom-1.5 left-1.5 bg-black/70 hover:bg-[#1B3B2B] text-white text-[9px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5"
                          >
                            <Star className="w-2.5 h-2.5 text-[#C5A059]" />
                            Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow"
                          title="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., The Royal Saffron & Pistachio Trunk"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Short Tagline
                  </label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    placeholder="1-line luxury summary shown on storefront card"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="3499"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Original MRP (₹, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    placeholder="3999"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>

                {!form.isBoxOnly && (
                  <div>
                    <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                    >
                      {HAMPER_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    {form.isBoxOnly ? 'Dimensions (e.g., 14" × 10" × 5")' : 'Net Weight (e.g., 1.8 kg)'}
                  </label>
                  <input
                    type="text"
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="Bestseller / New Arrival / Wedding Edit"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-5">
                  <input
                    id="prod-in-stock"
                    type="checkbox"
                    checked={form.inStock}
                    onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                    className="w-4 h-4 accent-[#1B3B2B]"
                  />
                  <label htmlFor="prod-in-stock" className="text-xs font-semibold text-[#1B3B2B]">
                    Available / In Stock on Storefront
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Full Product Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Describe craftsmanship, occasion, and presentation..."
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>
              </div>

              {/* Included Items (Hampers) OR Specifications (Trunks & Baskets) */}
              {!form.isBoxOnly ? (
                <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B3B2B]">
                      Included Items Inside Hamper
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, contents: [...prev.contents, ''] }))
                      }
                      className="text-xs font-bold text-[#8E6D2F] hover:text-[#1B3B2B] inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Item
                    </button>
                  </div>
                  {form.contents.map((itemText, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={itemText}
                        onChange={(e) => {
                          const next = [...form.contents];
                          next[idx] = e.target.value;
                          setForm({ ...form, contents: next });
                        }}
                        placeholder={`Item ${idx + 1} (e.g., Kashmiri Saffron 2g)`}
                        className="flex-1 bg-[#FAF7F2] border border-[#D8CEB8] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1B3B2B]"
                      />
                      {form.contents.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              contents: prev.contents.filter((_, i) => i !== idx)
                            }))
                          }
                          className="p-2 rounded-xl text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B3B2B]">
                      Box / Basket Specifications
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          specs: [...prev.specs, { label: '', value: '' }]
                        }))
                      }
                      className="text-xs font-bold text-[#8E6D2F] hover:text-[#1B3B2B] inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Spec
                    </button>
                  </div>
                  {form.specs.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={spec.label}
                        onChange={(e) => {
                          const next = [...form.specs];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setForm({ ...form, specs: next });
                        }}
                        placeholder="Label (e.g., Material)"
                        className="col-span-4 bg-[#FAF7F2] border border-[#D8CEB8] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1B3B2B]"
                      />
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...form.specs];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setForm({ ...form, specs: next });
                        }}
                        placeholder="Details"
                        className="col-span-7 bg-[#FAF7F2] border border-[#D8CEB8] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1B3B2B]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            specs: prev.specs.filter((_, i) => i !== idx)
                          }))
                        }
                        className="col-span-1 flex items-center justify-center text-rose-700 hover:bg-rose-50 rounded-xl"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Fallback Color Theme (when no photo uploaded) */}
              <div>
                <span className="block text-xs font-semibold text-[#2F3632] mb-1.5">
                  Card Color Theme (used when no photo is uploaded)
                </span>
                <div className="flex flex-wrap gap-2">
                  {GRADIENT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          accentGradient: preset.value,
                          iconAccent: preset.accent
                        })
                      }
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition ${
                        form.accentGradient === preset.value
                          ? 'border-[#1B3B2B] bg-[#F4EFE4] text-[#1B3B2B]'
                          : 'border-[#E2DAC6] bg-white text-[#5A5F5C]'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-br ${preset.value}`} />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-semibold bg-white border border-[#D4C9B2] text-[#1B3B2B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isCompressing}
                  className="inline-flex items-center gap-2 bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold px-6 py-2.5 rounded-full text-xs sm:text-sm transition shadow-md"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />}
                  {isSaving ? 'Saving...' : form._id ? 'Save Product Changes' : 'Publish Product Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <h3 className="font-serif-editorial text-2xl font-bold text-[#1B3B2B]">
              Delete Product?
            </h3>
            <p className="text-xs text-[#5A5F5C] leading-relaxed">
              Permanently remove <strong className="text-[#1B3B2B]">{deleteTarget.name}</strong>{' '}
              from your live storefront?
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-white border border-[#D4C9B2] text-[#1B3B2B]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-rose-700 hover:bg-rose-800 text-white"
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
