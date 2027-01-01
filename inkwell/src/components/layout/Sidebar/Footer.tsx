import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarFooter, SidebarMenuButton } from "@/components/ui/sidebar";
import { requireUser } from "@/server/auth/auth.guard";
import { AccountMenuContent } from "./AccountMenuContent";
import { SidebarLink } from "./SidebarLink";
import { SignOutItem } from "./SignOutItem";

export const Footer = async () => {
  const user = await requireUser();

  const displayName = user.name ?? user.email;

  return (
    <SidebarFooter>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton className='h-auto min-h-8 group-data-[collapsible=icon]:justify-center'>
              <Avatar size='sm'>
                {/* Google's photo host can refuse requests that carry a referrer. */}
                {user.photoUrl && (
                  <AvatarImage
                    src={user?.photoUrl}
                    alt=''
                    referrerPolicy='no-referrer'
                  />
                )}
                <AvatarFallback>
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className='group-data-[collapsible=icon]:hidden'>
                {displayName}
              </span>
            </SidebarMenuButton>
          }
        />
        <AccountMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuItem render={<SidebarLink href='/settings' />}>
              Profile
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span>Settings</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem
                  render={<SidebarLink href='/settings?tab=tokens' />}
                >
                  Extension Settings
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<SidebarLink href='/settings?tab=dashboard' />}
                >
                  Dashboard Settings
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<SidebarLink href='/settings?tab=journal' />}
                >
                  Journal Settings
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <SignOutItem />
          </DropdownMenuGroup>
        </AccountMenuContent>
      </DropdownMenu>
    </SidebarFooter>
  );
};
