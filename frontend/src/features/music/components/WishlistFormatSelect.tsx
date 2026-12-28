import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateWishlistAlbumFormat } from "@/features/music/api";
import { albumFormats, type WishlistAlbum } from "@/features/music/types";

export function WishlistFormatSelect({ album }: { album: WishlistAlbum }) {
  const mutation = useUpdateWishlistAlbumFormat(album.id);
  const format = mutation.isPending ? mutation.variables : album.format;

  return (
    <Select
      value={format}
      disabled={mutation.isPending}
      onValueChange={(value) => {
        if (value != null && value !== album.format) mutation.mutate(value);
      }}
    >
      <SelectTrigger size="sm" aria-label={`Format of ${album.name}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {albumFormats.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
