import type { JournalInfo } from "@/types/journal.type";
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { BookPlus, Glasses, SquareLibrary } from "lucide-react";
import { JournalYear } from "./JournalYear";
import { SidebarLink } from "./SidebarLink";

const bookShelfList = [
  {
    id: "shelves",
    text: "Shelves",
    link: "/books/shelves",
    Icon: SquareLibrary,
  },
  {
    id: "new",
    text: "Add new book",
    link: "/books/new",
    Icon: BookPlus,
  },
  {
    id: "librarian",
    text: "Librarian",
    link: "/librarian",
    Icon: Glasses,
  },
];

export const Content = ({
  journals,
}: Readonly<{ journals: JournalInfo[] }>) => {
  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Book shelves</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {bookShelfList.map(({ link, text, id, Icon }) => (
              <SidebarMenuItem key={id}>
                <SidebarMenuButton
                  className='h-auto min-h-8'
                  render={<SidebarLink href={link} />}
                >
                  {Icon && <Icon />}
                  <span>{text}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Journals</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu aria-label='Journals'>
            {journals.map((journal) => (
              <JournalYear key={journal.year} journal={journal} />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  );
};
