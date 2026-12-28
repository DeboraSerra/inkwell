import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { pageLinks, shelfPath } from "@/server/library/shelf-filters";
import type { MouseEvent } from "react";
import { useLoadedShelf } from "@/hooks/use-books-context";

export const BooksPagination = () => {
  const {
    filters,
    showShelf,
    shelf: { page, pageCount },
  } = useLoadedShelf();

  // The page isn't in the address, so every link opens the shelf itself (in a
  // new tab, its first page); a click shows the page here.
  const href = shelfPath(filters.shelf);
  const goTo = (target: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    showShelf({ ...filters, page: target });
  };

  return (

      
      <Pagination className='md:mx-0 w-fit mx-auto'>
        <PaginationContent>
          {page > 1 && (
            <PaginationItem>
              <PaginationPrevious
                href={href}
                onClick={goTo(page - 1)}
              />
            </PaginationItem>
          )}
          {pageLinks(page, pageCount).map((link, index) => (
            <PaginationItem
              key={link === "ellipsis" ? `ellipsis-${index}` : link}
            >
              {link === "ellipsis" ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink
                  href={href}
                  onClick={goTo(link)}
                  isActive={link === page}
                >
                  {link}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}
          {page < pageCount && (
            <PaginationItem>
              <PaginationNext
                href={href}
                onClick={goTo(page + 1)}
              />
            </PaginationItem>
          )}
        </PaginationContent>
      </Pagination>
  );
};
