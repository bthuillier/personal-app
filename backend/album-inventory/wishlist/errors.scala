package wishlist

case class AlbumNotFoundException(id: String)
    extends Exception(s"Album with id $id not found in wishlist")
